import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { GraduationCap } from 'lucide-react'
import { useCollection } from '@/data'
import { SalleSession, VignetteDate } from '@/modules/consultation/consultants/components/formations/BlocsFormation'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { useDatesSession } from '@/modules/consultation/consultants/hooks/useTextesSession'
import { BadgeSession } from '@/shared/blocs/BadgesConsultation'
import { LigneCompte, PucesCompte } from '@/shared/blocs/CadreCompte'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { DocumentPaiement } from '@/modules/consultation/consultants/components/mes/DocumentPaiement'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Compte, InscriptionFormation, ServiceConsultant, SessionFormation } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { comptesQuiSuivent, etatSession, mesFormationsDe, peutRejoindreSession, recuFormationDe, rejoindreFormation, suit } from '@/shared/utils/formations'
import { fcfa } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'

/** Une inscription, avec sa session et sa formation (lues une fois). */
type Ligne = { i: InscriptionFormation; s: SessionFormation; service: ServiceConsultant }
type Groupe = 'aVenir' | 'passees'
/** Les filtres de « Mes formations », comme ceux de « Mes consultations ». */
const FILTRES = ['aVenir', 'passees', 'toutes'] as const
type FiltreFormations = (typeof FILTRES)[number]

/**
 * Les formations d'un client (personne : « Mes formations » ; école et
 * entreprise : l'onglet « Formations » de leurs Consultations) : ses
 * inscriptions aux sessions, filtrées comme « Mes consultations » (À venir,
 * Passées, Toutes ; dans l'adresse, `?vue=`), avec la ligne commune de « Mon
 * compte ». Une session en ligne se rejoint le jour prévu ; après la session,
 * « Donner mon avis ».
 */
export function ListeFormations({ compte }: { compte: Compte }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mesFormations' })
  const { t: tc } = useTranslation()
  const { type } = useTextesService()
  const { ligne: datesDe } = useDatesSession()
  const sessions = useCollection('sessionsFormation')
  const services = useCollection('servicesConsultant')
  const experts = useCollection('experts')
  const [maintenant] = useState(() => new Date())
  const [aNoter, setANoter] = useState<Ligne | null>(null)
  const avis = useCollection('avisConsultants')
  // Ses inscriptions : celles qu'il a payées, et celles où quelqu'un l'a inscrit comme participant.
  const lignes = useCollection('inscriptionsFormation')
    .filter((i) => suit(i, compte))
    .flatMap((i) => {
      const s = sessions.find((x) => x.id === i.sessionId)
      const service = services.find((x) => x.id === i.serviceId)
      return s && service ? [{ i, s, service }] : []
    })
  const groupeDe = ({ s }: Ligne): Groupe => (etatSession(s, maintenant) === 'passee' ? 'passees' : 'aVenir')
  const aVenir = lignes.filter((l) => groupeDe(l) === 'aVenir').toSorted((a, b) => a.s.quand.localeCompare(b.s.quand))
  const passees = lignes.filter((l) => groupeDe(l) === 'passees').toSorted((a, b) => b.s.quand.localeCompare(a.s.quand))
  const listes: Record<FiltreFormations, Ligne[]> = { aVenir, passees, toutes: [...aVenir, ...passees] }
  const [params] = useParametresRecherche()
  const filtre = FILTRES.find((f) => f === params.get('vue')) ?? 'aVenir'
  const base = mesFormationsDe(compte)
  const liste = listes[filtre]

  if (lignes.length === 0)
    return (
      <EmptyState
        icone={GraduationCap}
        titre={t('vide')}
        texte={t('videTexte')}
        action={
          <Button asChild>
            <Lien to={`${ROUTES.consultation}?vue=formations`}>{t('trouver')}</Lien>
          </Button>
        }
        className="rounded-none border-x-0 border-b-0 bg-transparent px-4 py-8"
      />
    )

  // Un espace consultant suit aussi les formations de la personne qui le possède : celles qu'elle a payées ont leur reçu.
  const ids = comptesQuiSuivent(compte)
  const payeur = (i: InscriptionFormation) => ids.includes(i.compteId)
  const participant = (i: InscriptionFormation) => (i.participants ?? []).some((p) => ids.includes(p.compteId))
  const aDonneAvis = (i: InscriptionFormation) => avis.some((a) => a.inscriptionId === i.id && !!a.compteId && ids.includes(a.compteId))
  const actions = (l: Ligne, groupe: Groupe) => {
    const { i, s, service } = l
    return (
      <>
        {groupe === 'aVenir' && participant(i) && peutRejoindreSession(s, maintenant) && (
          <Button asChild size="md">
            <Lien to={rejoindreFormation(compte, s.id)}>{t('rejoindre')}</Lien>
          </Button>
        )}
        {groupe === 'passees' && !aDonneAvis(i) && (
          <Button size="md" onClick={() => setANoter(l)}>
            {t('donnerAvis')}
          </Button>
        )}
        <Button asChild variant="secondary" size="md">
          <Lien to={ROUTES.formationConsultant(service.id)}>{t('voir')}</Lien>
        </Button>
        {payeur(i) && i.paiementId && (
          <Button asChild variant="outline" size="md">
            <Lien to={recuFormationDe(compte, i.paiementId)}>{t('recu')}</Lien>
          </Button>
        )}
      </>
    )
  }
  const lieu = (s: SessionFormation) => (s.mode === 'enLigne' ? tc('consultation.modesCourts.enLigne') : s.adresse || tc('consultation.modesCourts.presentiel'))

  return (
    <>
      <PucesCompte titre={t('filtres')} puces={FILTRES.map((f) => ({ cle: f, vers: f === 'aVenir' ? base : `${base}${base.includes('?') ? '&' : '?'}vue=${f}`, libelle: t(`groupes.${f}`, { count: listes[f].length }), actif: f === filtre }))} />
      {liste.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t(`videFiltre.${filtre}`)}</p>
      ) : (
        <div className="flex flex-col">
          {liste.map((l) => {
            const x = experts.find((e) => e.id === l.service.expertId)
            return (
              <LigneCompte
                key={l.i.id}
                image={<VignetteDate quand={l.s.quand} />}
                badges={
                  <>
                    <BadgeSession etat={etatSession(l.s, maintenant)} />
                    <Badge variant="violet">{type(l.service)}</Badge>
                    <Badge variant="gray">{tc(`consultation.modesCourts.${l.s.mode}`)}</Badge>
                    {aDonneAvis(l.i) && <Badge variant="green">{t('avisDonne')}</Badge>}
                  </>
                }
                titre={l.service.titre}
                sous={x ? [x.nom, x.titre].filter(Boolean).join(' · ') : undefined}
                details={
                  payeur(l.i)
                    ? [datesDe(l.s), lieu(l.s), t('places', { count: l.i.places || 1 }), l.i.montant > 0 ? fcfa(l.i.montant) : t('gratuit'), t('pour', { noms: (l.i.participants ?? []).map((p) => (ids.includes(p.compteId) ? t('vous') : p.nom)).join(', ') })].join(' · ')
                    : [datesDe(l.s), lieu(l.s), t('inscritPar', { nom: l.i.nom })].join(' · ')
                }
                actions={actions(l, groupeDe(l))}
              />
            )
          })}
        </div>
      )}
      {aNoter && (
        <ModaleAvis
          genre="consultant"
          id={aNoter.service.expertId}
          nom={experts.find((e) => e.id === aNoter.service.expertId)?.nom ?? ''}
          open
          onClose={() => setANoter(null)}
          rendezVous={{ id: aNoter.i.id, expertId: aNoter.service.expertId, titre: aNoter.service.titre, inscription: true }}
        />
      )}
    </>
  )
}

/** Une session en ligne rejointe depuis « Mes formations » (`?rejoindre=`) : seulement le jour même, pour un inscrit. */
export function SalleFormationClient({ compte, sessionId }: { compte: Compte; sessionId: string }) {
  const navigate = useNavigate()
  const s = useCollection('sessionsFormation').find((x) => x.id === sessionId)
  const service = useCollection('servicesConsultant').find((x) => x.id === s?.serviceId)
  // Seuls les participants (les personnes inscrites) entrent dans la salle.
  const ids = comptesQuiSuivent(compte)
  const inscrit = useCollection('inscriptionsFormation').some((i) => i.sessionId === sessionId && (i.participants ?? []).some((p) => ids.includes(p.compteId)))
  const [maintenant] = useState(() => new Date())
  if (!s || !service || !inscrit || !peutRejoindreSession(s, maintenant)) return <MessagePage type="404" />
  return <SalleSession s={s} service={service} moi={compte} estConsultant={false} onQuitter={() => void navigate({ href: mesFormationsDe(compte) })} />
}

/** Le reçu d'une place payée, dans « Mes formations » : « Retour » y ramène. */
export function RecuFormation({ compte, paiementId }: { compte: Compte; paiementId: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mesFormations' })
  const ids = comptesQuiSuivent(compte)
  const p = useCollection('paiementsConsultation').find((x) => x.id === paiementId && ids.includes(x.clientCompteId) && !!x.inscriptionId)
  // Un espace consultant les retrouve dans « Sessions de formation › Formations suivies ».
  return p ? <DocumentPaiement p={p} retour={mesFormationsDe(compte)} libelleRetour={compte.role === 'consultant' ? t('suivies') : t('titre')} /> : <MessagePage type="404" />
}
