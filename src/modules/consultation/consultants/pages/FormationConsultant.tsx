import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { BadgeCheck, CalendarX2, CircleCheck, Eye, UsersRound } from 'lucide-react'
import { useCollection } from '@/data'
import { useConsultantPublic } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { PhotoConsultant } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { CarteService } from '@/modules/consultation/consultants/components/CarteService'
import { FenetreInscription, LigneSession } from '@/modules/consultation/consultants/components/formations/BlocsFormation'
import { usePlacesTexte } from '@/modules/consultation/consultants/hooks/useTextesSession'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { Ariane, BoutonFavori } from '@/modules/ecole/etablissements/components/Bases'
import { BoutonPartager, GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { BarreActionMobile } from '@/shared/blocs/BarreActionMobile'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import type { SessionFormation } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { etatSession, fermetureDe, mesFormationsDe, participeA } from '@/shared/utils/formations'
import { ROUTES } from '@/shared/utils/routes'

/**
 * La page d'une formation d'un consultant (séminaire, conférence, atelier,
 * formation ; demande du 2026-12-15) : ce qu'elle est (la carte du service),
 * puis ses sessions à venir, chacune avec sa date, son lieu ou « En ligne »,
 * ses places restantes et le prix d'une place : « S’inscrire » (paiement de sa
 * place) ou « Inscrit ». À droite, le consultant, et « Pour votre équipe » :
 * demander la formation pour un groupe (prix pour le groupe, comme une
 * consultation). Le consultant la voit en aperçu, sans s'inscrire.
 */
export function FormationConsultant() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <Page />
      </ChargementDonnees>
    </div>
  )
}

function Page() {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation' })
  const { t: tr } = useTranslation('consultation')
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const { account } = useSession()
  const service = useCollection('servicesConsultant').find((s) => s.id === id && s.type === 'formation')
  const c = useConsultantPublic(service?.expertId ?? '', account?.consultantId)
  const sessions = useCollection('sessionsFormation').filter((s) => s.serviceId === id)
  const inscriptions = useCollection('inscriptionsFormation')
  const placesTexte = usePlacesTexte()
  const { prix } = useTextesService()
  const [maintenant] = useState(() => new Date())
  const [choisie, setChoisie] = useState<SessionFormation | null>(null)
  // La formation d'un consultant visible (ou la sienne, en aperçu), en ligne et pas masquée par YIBOLO.
  if (!service || !c || !c.services.some((s) => s.id === service.id)) return <MessagePage type="404" />
  const apercu = account?.consultantId === c.id
  // On s'inscrit depuis son espace personnel, une école ou une entreprise (comme « Demander ») ; pas depuis un espace consultant.
  const client = !apercu && account?.role !== 'consultant'
  const aVenir = sessions.filter((s) => etatSession(s, maintenant) === 'aVenir').toSorted((a, b) => a.quand.localeCompare(b.quand))
  // Inscrit à la session : il l'a payée ou il y participe.
  const mienne = (s: SessionFormation) => inscriptions.find((i) => i.sessionId === s.id && i.statut === 'inscrite' && participeA(i, account?.id))
  const prochaine = aVenir.find((s) => !mienne(s) && !fermetureDe(s, inscriptions))
  const action = (s: SessionFormation) => {
    if (!client) return undefined
    if (mienne(s))
      return (
        <Button asChild size="sm" variant="secondary">
          <Lien to={account ? mesFormationsDe(account) : ROUTES.mesFormations}>
            <CircleCheck aria-hidden /> {t('inscrit')}
          </Lien>
        </Button>
      )
    const fermeture = fermetureDe(s, inscriptions)
    if (fermeture)
      return (
        <Button size="sm" disabled>
          {t(fermeture === 'complet' ? 'complet' : 'fermee')}
        </Button>
      )
    return (
      <Button size="sm" onClick={() => setChoisie(s)}>
        {t('sInscrire')}
      </Button>
    )
  }
  return (
    <>
      {apercu && (
        <Encadre ton="info" icone={Eye} className="rounded-md max-sm:mx-4">
          {t('apercu')}{' '}
          <Lien to={ROUTES.espaceConsultant.sessions(service.id)} className="font-bold whitespace-nowrap text-primary">
            {t('gererSessions')}
          </Lien>
        </Encadre>
      )}
      <Ariane items={[{ label: tr('ariane'), to: apercu ? undefined : ROUTES.consultation }, { label: tr('liste.arianeFormations'), to: apercu ? undefined : `${ROUTES.consultation}?vue=formations` }, { label: service.titre }]} />
      <GrilleFiche
        aside={
          <>
            <Carte className="gap-3 p-4">
              <Lien to={ROUTES.consultant(c.id)} className="flex items-center gap-3 no-underline">
                <PhotoConsultant src={c.photo || undefined} nom={c.nom} civilite={c.civilite} />
                <span className="flex min-w-0 flex-col">
                  <b className="flex items-center gap-1 text-base text-foreground">
                    {c.nom}
                    <BadgeCheck role="img" aria-label={tr('vignette.verifie')} className="size-4 shrink-0 text-primary" />
                  </b>
                  <span className="text-sm text-muted-foreground">{c.titre ?? c.domainesNoms.join(', ')}</span>
                </span>
              </Lien>
              {client && prochaine && (
                <Button className="max-lg:hidden" onClick={() => setChoisie(prochaine)}>
                  {t('sInscrireProchaine')}
                </Button>
              )}
              {!apercu && (
                <span className="flex flex-wrap gap-2">
                  <BoutonFavori id={service.id} kind="formationConsultant" />
                  <BoutonPartager titre={service.titre} />
                </span>
              )}
            </Carte>
            {client && (
              <Carte className="gap-2 p-4">
                <TitreCarte niveau={3}>
                  <UsersRound className="size-5 text-primary" aria-hidden /> {t('equipe.titre')}
                </TitreCarte>
                <p className="text-sm text-muted-foreground">{t('equipe.texte', { prix: prix(service) })}</p>
                <Button asChild variant="secondary">
                  <Lien to={ROUTES.demander(c.id, service.id)}>{t('equipe.bouton')}</Lien>
                </Button>
              </Carte>
            )}
          </>
        }
      >
        <CarteService s={service} sansPrix principal className="p-5" />
        <Carte className="gap-1 p-5">
          <TitreCarte>{t('sessions', { count: aVenir.length })}</TitreCarte>
          {aVenir.length === 0 ? (
            <EmptyState icone={CalendarX2} titre={t('aucuneSession')} texte={apercu ? t('aucuneSessionApercu') : t('aucuneSessionTexte')} className="rounded-none border-0 bg-transparent px-0 py-6" />
          ) : (
            aVenir.map((s) => <LigneSession key={s.id} s={s} places={placesTexte(s)} action={action(s)} />)
          )}
        </Carte>
      </GrilleFiche>
      {client && prochaine && (
        <BarreActionMobile>
          <Button size="lg" className="flex-1" onClick={() => setChoisie(prochaine)}>
            {t('sInscrireProchaine')}
          </Button>
        </BarreActionMobile>
      )}
      {choisie && <FenetreInscription s={choisie} service={service} ouverte onFermer={() => setChoisie(null)} />}
    </>
  )
}
