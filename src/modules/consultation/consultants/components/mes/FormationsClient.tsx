import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { GraduationCap } from 'lucide-react'
import { useCollection } from '@/data'
import { SalleSession, LigneSession } from '@/modules/consultation/consultants/components/formations/BlocsFormation'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import type { Compte, InscriptionFormation, ServiceConsultant, SessionFormation } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { annulerInscription, etatSession, mesFormationsDe, peutRejoindreSession, rejoindreFormation } from '@/shared/utils/formations'
import { mesConsultationsDe } from '@/shared/utils/rendezVous'
import { annulationGratuite } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/** Une inscription, avec sa session et sa formation (lues une fois). */
type Ligne = { i: InscriptionFormation; s: SessionFormation; service: ServiceConsultant }
type Groupe = 'aVenir' | 'passees' | 'annulees'

/**
 * Les formations d'un client (personne : « Mes formations » ; école et
 * entreprise : l'onglet « Formations » de leurs Consultations) : ses
 * inscriptions aux sessions, à venir, passées, annulées. Une session en ligne
 * se rejoint le jour même ; une inscription s'annule (remboursée jusqu'à
 * l'annulation gratuite du consultant) ; après la session, « Donner mon avis ».
 */
export function ListeFormations({ compte }: { compte: Compte }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mesFormations' })
  const sessions = useCollection('sessionsFormation')
  const services = useCollection('servicesConsultant')
  const experts = useCollection('experts')
  const dispos = useCollection('disponibilitesConsultant')
  const [maintenant] = useState(() => new Date())
  const [aAnnuler, setAAnnuler] = useState<Ligne | null>(null)
  const [aNoter, setANoter] = useState<Ligne | null>(null)
  const lignes = useCollection('inscriptionsFormation')
    .filter((i) => i.compteId === compte.id)
    .flatMap((i) => {
      const s = sessions.find((x) => x.id === i.sessionId)
      const service = services.find((x) => x.id === i.serviceId)
      return s && service ? [{ i, s, service }] : []
    })
  const groupeDe = ({ i, s }: Ligne): Groupe => (i.statut === 'annulee' || s.statut === 'annulee' ? 'annulees' : etatSession(s, maintenant) === 'passee' ? 'passees' : 'aVenir')
  const groupes: { cle: Groupe; liste: Ligne[] }[] = [
    { cle: 'aVenir', liste: lignes.filter((l) => groupeDe(l) === 'aVenir').toSorted((a, b) => a.s.quand.localeCompare(b.s.quand)) },
    { cle: 'passees', liste: lignes.filter((l) => groupeDe(l) === 'passees').toSorted((a, b) => b.s.quand.localeCompare(a.s.quand)) },
    { cle: 'annulees', liste: lignes.filter((l) => groupeDe(l) === 'annulees').toSorted((a, b) => b.s.quand.localeCompare(a.s.quand)) },
  ]
  // L'annulation gratuite du consultant (24 h par défaut), comme pour un rendez-vous.
  const gratuite = (l: Ligne) => annulationGratuite(l.s, dispos.find((d) => d.id === l.s.expertId)?.annulation ?? 24, maintenant)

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

  const actions = (l: Ligne, groupe: Groupe) => {
    const { i, s, service } = l
    const recu = i.paiementId && (
      <Button asChild size="sm" variant="ghost">
        <Lien to={mesConsultationsDe(compte, 'recu', i.paiementId)}>{t('recu')}</Lien>
      </Button>
    )
    if (groupe === 'aVenir')
      return (
        <>
          {peutRejoindreSession(s, maintenant) && (
            <Button asChild size="sm">
              <Lien to={rejoindreFormation(compte, s.id)}>{t('rejoindre')}</Lien>
            </Button>
          )}
          <Button asChild size="sm" variant="secondary">
            <Lien to={ROUTES.formationConsultant(service.id)}>{t('voir')}</Lien>
          </Button>
          {recu}
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setAAnnuler(l)}>
            {t('annuler')}
          </Button>
        </>
      )
    if (groupe === 'passees')
      return (
        <>
          {i.avisId ? (
            <Badge variant="green">{t('avisDonne')}</Badge>
          ) : (
            <Button size="sm" onClick={() => setANoter(l)}>
              {t('donnerAvis')}
            </Button>
          )}
          {recu}
        </>
      )
    return recu || undefined
  }
  const motifAnnulee = ({ i, s }: Ligne) => (i.annuleePar === 'consultant' || s.statut === 'annulee' ? t('annuleeConsultant', { motif: s.motifAnnulation ?? '' }) : t('annuleeVous'))

  return (
    <>
      {groupes.map(
        ({ cle, liste }) =>
          liste.length > 0 && (
            <section key={cle} aria-labelledby={`formations-${cle}`} className="flex flex-col">
              <h2 id={`formations-${cle}`} className="pt-1 pb-1 text-base font-extrabold text-foreground">
                {t(`groupes.${cle}`, { count: liste.length })}
              </h2>
              {liste.map((l) => {
                const x = experts.find((e) => e.id === l.service.expertId)
                return (
                  <LigneSession
                    key={l.i.id}
                    s={l.s}
                    enTete={
                      <span className="flex min-w-0 flex-col">
                        <Lien to={ROUTES.formationConsultant(l.service.id)} className="text-base font-extrabold break-words text-foreground no-underline hover:text-primary hover:underline">
                          {l.service.titre}
                        </Lien>
                        <span className="text-sm text-muted-foreground">
                          {x?.nom}
                          {cle === 'annulees' && ` · ${motifAnnulee(l)}`}
                        </span>
                      </span>
                    }
                    action={actions(l, cle)}
                  />
                )
              })}
            </section>
          ),
      )}
      <AlertDialog open={!!aAnnuler} onOpenChange={(o) => !o && setAAnnuler(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('annulerTitre')}</AlertDialogTitle>
            <AlertDialogDescription>{aAnnuler && (gratuite(aAnnuler) ? t('annulerRembourse') : t('annulerNonRembourse'))}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('garder')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive-solid"
              onClick={async () => {
                if (!aAnnuler) return
                const rembourse = gratuite(aAnnuler)
                await annulerInscription(aAnnuler.i, aAnnuler.s, aAnnuler.service, rembourse)
                toast.success(rembourse ? t('annuleeRembourse') : t('annulee'))
                setAAnnuler(null)
              }}
            >
              {t('confirmerAnnulation')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
  const inscrit = useCollection('inscriptionsFormation').some((i) => i.sessionId === sessionId && i.compteId === compte.id && i.statut === 'inscrite')
  const [maintenant] = useState(() => new Date())
  if (!s || !service || !inscrit || !peutRejoindreSession(s, maintenant)) return <MessagePage type="404" />
  return <SalleSession s={s} service={service} moi={compte} estConsultant={false} onQuitter={() => void navigate({ href: mesFormationsDe(compte) })} />
}
