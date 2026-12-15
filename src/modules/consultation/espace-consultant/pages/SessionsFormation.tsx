import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { CalendarPlus, Eye } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { LigneSession, SalleSession } from '@/modules/consultation/consultants/components/formations/BlocsFormation'
import { useInscritsTexte } from '@/modules/consultation/consultants/hooks/useTextesSession'
import { FenetreSession } from '@/modules/consultation/espace-consultant/components/FenetreSession'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ } from '@/shared/blocs/Formulaire'
import { Portrait } from '@/shared/blocs/Rangees'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { InscriptionFormation, ServiceConsultant, SessionFormation } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative } from '@/shared/utils/dates'
import { fcfa, num } from '@/shared/utils/format'
import { annulerSession, etatSession, fermerInscriptions, inscritsDe, peutRejoindreSession, placesPrises } from '@/shared/utils/formations'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Les sessions d'une formation, dans l'espace du consultant (« Mes services »
 * › Sessions ; demande du 2026-12-15) : ses chiffres (sessions à venir,
 * inscrits, revenus nets), « Publier une session », puis chaque session (à
 * venir, terminées, annulées) avec ses inscrits (places, participants) ; une
 * session en ligne se rejoint le jour prévu (`?rejoindre=`) ; les inscriptions
 * se ferment ou se rouvrent (complète, elle se ferme seule) ; une session à
 * venir s'annule (motif : chaque inscrit est remboursé et prévenu).
 */
export function SessionsFormation() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Sessions />
    </ChargementDonnees>
  )
}

type Groupe = 'aVenir' | 'passees' | 'annulees'

function Sessions() {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions' })
  const { t: tc } = useTranslation()
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const { account } = useSession()
  const moi = useMoiConsultant()
  const navigate = useNavigate()
  const [params] = useParametresRecherche()
  const service = useCollection('servicesConsultant').find((s) => s.id === id && s.type === 'formation' && s.expertId === moi?.id)
  const sessions = useCollection('sessionsFormation').filter((s) => s.serviceId === id)
  const inscriptions = useCollection('inscriptionsFormation')
  const paiements = useCollection('paiementsConsultation')
  const inscritsTexte = useInscritsTexte()
  const [maintenant] = useState(() => new Date())
  const [publier, setPublier] = useState(false)
  const [ouverte, setOuverte] = useState<string | null>(null)
  const [aAnnuler, setAAnnuler] = useState<SessionFormation | null>(null)
  if (!moi || !service || !account) return <MessagePage type="404" />

  // Une session en ligne rejointe depuis cette page.
  const rejoindre = sessions.find((s) => s.id === params.get('rejoindre'))
  if (rejoindre && peutRejoindreSession(rejoindre, maintenant)) return <SalleSession s={rejoindre} service={service} moi={account} estConsultant onQuitter={() => void navigate({ href: ROUTES.espaceConsultant.sessions(service.id) })} />

  const groupeDe = (s: SessionFormation): Groupe => (s.statut === 'annulee' ? 'annulees' : etatSession(s, maintenant) === 'passee' ? 'passees' : 'aVenir')
  const groupes: { cle: Groupe; liste: SessionFormation[] }[] = [
    { cle: 'aVenir', liste: sessions.filter((s) => groupeDe(s) === 'aVenir').toSorted((a, b) => a.quand.localeCompare(b.quand)) },
    { cle: 'passees', liste: sessions.filter((s) => groupeDe(s) === 'passees').toSorted((a, b) => b.quand.localeCompare(a.quand)) },
    { cle: 'annulees', liste: sessions.filter((s) => groupeDe(s) === 'annulees').toSorted((a, b) => b.quand.localeCompare(a.quand)) },
  ]
  const aVenir = groupes[0]!.liste
  const inscritsAVenir = aVenir.reduce((n, s) => n + placesPrises(s, inscriptions), 0)
  const placesAVenir = aVenir.reduce((n, s) => n + s.places, 0)
  const idsInscriptions = new Set(inscriptions.filter((i) => i.serviceId === service.id).map((i) => i.id))
  const revenus = paiements.filter((p) => p.statut === 'paye' && p.inscriptionId && idsInscriptions.has(p.inscriptionId)).reduce((n, p) => n + p.montant - p.commission, 0)
  const chiffres: Chiffre[] = [
    { nom: t('chiffres.aVenir'), valeur: num(aVenir.length) },
    { nom: t('chiffres.inscrits'), valeur: num(inscritsAVenir), detail: placesAVenir ? t('chiffres.remplissage', { pct: num(Math.round((inscritsAVenir / placesAVenir) * 100)) }) : undefined },
    { nom: t('chiffres.passees'), valeur: num(groupes[1]!.liste.length) },
    { nom: t('chiffres.revenus'), valeur: fcfa(revenus), detail: t('chiffres.revenusDetail') },
  ]

  const basculerInscriptions = async (s: SessionFormation, fermer: boolean) => {
    try {
      await fermerInscriptions(s, fermer)
      toast.success(t(fermer ? 'fermees' : 'rouvertes'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  const actions = (s: SessionFormation, groupe: Groupe) => {
    const n = placesPrises(s, inscriptions)
    return (
      <>
        {groupe === 'aVenir' && peutRejoindreSession(s, maintenant) && (
          <Button asChild size="sm">
            <Lien to={ROUTES.espaceConsultant.sessions(service.id, s.id)}>{t('rejoindre')}</Lien>
          </Button>
        )}
        <Button size="sm" variant="secondary" aria-expanded={ouverte === s.id} onClick={() => setOuverte(ouverte === s.id ? null : s.id)}>
          {t('inscrits', { count: n })}
        </Button>
        {groupe === 'aVenir' && etatSession(s, maintenant) === 'aVenir' && (
          <Button size="sm" variant="outline" onClick={() => void basculerInscriptions(s, s.statut === 'ouverte')}>
            {t(s.statut === 'ouverte' ? 'fermer' : 'rouvrir')}
          </Button>
        )}
        {groupe === 'aVenir' && (
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setAAnnuler(s)}>
            {t('annuler')}
          </Button>
        )}
      </>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace
        titre={t('titre', { titre: service.titre })}
        sousTitre={t('sousTitre')}
        miettes={[{ label: t('services'), to: ROUTES.espaceConsultant.services }, { label: service.titre }]}
        actions={
          <span className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Lien to={ROUTES.formationConsultant(service.id)}>
                <Eye aria-hidden /> {t('voirPage')}
              </Lien>
            </Button>
            <Button onClick={() => setPublier(true)}>
              <CalendarPlus aria-hidden /> {t('publier')}
            </Button>
          </span>
        }
      />
      <CartePro titre={t('chiffres.titre')} titreMasque>
        <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
      </CartePro>
      {sessions.length === 0 ? (
        <EmptyState
          icone={CalendarPlus}
          titre={t('vide')}
          texte={t('videTexte')}
          action={<Button onClick={() => setPublier(true)}>{t('publier')}</Button>}
        />
      ) : (
        groupes.map(
          ({ cle, liste }) =>
            liste.length > 0 && (
              <CartePro key={cle} titre={t(`groupes.${cle}`, { count: liste.length })}>
                <div className="flex flex-col">
                  {liste.map((s) => (
                    <div key={s.id} className="flex flex-col">
                      <LigneSession s={s} places={inscritsTexte(s)} action={actions(s, cle)} />
                      {ouverte === s.id && <ListeInscrits liste={inscritsDe(s, inscriptions)} />}
                    </div>
                  ))}
                </div>
              </CartePro>
            ),
        )
      )}
      {publier && <FenetreSession service={service} adresseParDefaut={moi.adresse} onFermer={() => setPublier(false)} />}
      {aAnnuler && <FenetreAnnulerSession s={aAnnuler} service={service} nom={moi.nom} inscrits={inscritsDe(aAnnuler, inscriptions).length} onFermer={() => setAAnnuler(null)} />}
    </div>
  )
}

/** Les inscrits d'une session : leur nom, leur type (personne, entreprise, école), leurs places et participants, quand ils se sont inscrits. */
function ListeInscrits({ liste }: { liste: InscriptionFormation[] }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions' })
  const { t: tc } = useTranslation()
  const comptes = useCollection('comptes')
  if (liste.length === 0) return <p className="mb-3 rounded-md bg-background px-4 py-3 text-sm text-muted-foreground">{t('aucunInscrit')}</p>
  return (
    <ul aria-label={t('listeInscrits')} className="mb-3 flex flex-col rounded-md bg-background px-4">
      {liste.map((i) => {
        const c = comptes.find((x) => x.id === i.compteId)
        return (
          <li key={i.id} className="flex items-center gap-3 border-t border-border py-2.5 first:border-t-0">
            <Portrait src={c?.avatar || undefined} civilite={c?.civilite} taille="petite" />
            <span className="flex min-w-0 flex-1 flex-col">
              <b className="text-sm break-words text-foreground">{i.nom}</b>
              <span className="text-meta text-muted-foreground">
                {tc(`consultation.typesClient.${i.clientType}`)} · {t('places', { count: i.places || 1 })} · {t('inscritLe', { quand: dateRelative(i.le) })}
              </span>
              {i.participants && i.participants.length > 0 && <span className="text-meta [overflow-wrap:anywhere] text-foreground-soft">{t('participants', { noms: i.participants.map((p) => p.nom).join(', ') })}</span>}
            </span>
            <b className="shrink-0 text-sm text-foreground">{i.montant > 0 ? fcfa(i.montant) : t('gratuit')}</b>
          </li>
        )
      })}
    </ul>
  )
}

/** Annuler une session : le motif est envoyé à chaque inscrit, qui est remboursé. */
function FenetreAnnulerSession({ s, service, nom, inscrits, onFermer }: { s: SessionFormation; service: ServiceConsultant; nom: string; inscrits: number; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions.annulation' })
  const { t: tc } = useTranslation()
  const [motif, setMotif] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreur = essai && motif.trim().length < 5 ? t('erreur') : undefined
  const confirmer = async () => {
    setEssai(true)
    if (motif.trim().length < 5) return
    setEnvoi(true)
    try {
      await annulerSession(s, service, { nom }, motif)
      toast.success(t('faite', { count: inscrits }))
      onFermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={t('sousTitre', { count: inscrits })}
      pied={
        <>
          <Button variant="secondary" onClick={onFermer}>
            {t('garder')}
          </Button>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void confirmer()}>
            {t('confirmer')}
          </Button>
        </>
      }
    >
      <Champ id="annulation-motif" label={t('motif')} requis erreur={erreur}>
        <Textarea id="annulation-motif" rows={3} maxLength={300} value={motif} onChange={(e) => setMotif(e.target.value)} aria-invalid={!!erreur || undefined} placeholder={t('motifExemple')} />
      </Champ>
    </Fenetre>
  )
}
