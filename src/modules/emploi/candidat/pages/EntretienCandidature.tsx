import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Video } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { ConfirmerEntretien } from '@/modules/emploi/candidat/components/EntretienCandidat'
import { BadgeCandidature, BadgeEntretien } from '@/shared/blocs/BadgesEmploi'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { FaitsEntretien } from '@/shared/blocs/FaitsEntretien'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Conversation } from '@/shared/blocs/Salle'
import { SalleEntretien } from '@/shared/blocs/SalleEntretien'
import { SkeletonCard, SkeletonZone } from '@/shared/blocs/Squelettes'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { peutRejoindre } from '@/shared/utils/entretiens'
import { ROUTES } from '@/shared/utils/routes'

/**
 * L'entretien d'une candidature, vu par le candidat : l'offre et l'entreprise,
 * l'état de la candidature et de l'entretien, les détails (format, jour, heure,
 * adresse, note) ; « Confirmer l’entretien » ou « Je ne peux pas » ;
 * « Rejoindre l’entretien » le jour venu (l'appel s'ouvre dans la page) ; les
 * échanges avec l'entreprise.
 */
export function EntretienCandidature() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-6 sm:gap-3 sm:px-4 sm:pt-4">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonCard />
          </SkeletonZone>
        }
      >
        <Entretien />
      </ChargementDonnees>
    </div>
  )
}

function Entretien() {
  const { t } = useTranslation('candidat', { keyPrefix: 'entretien' })
  const { t: tc } = useTranslation()
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const { account } = useSession()
  const [params, setParams] = useParametresRecherche()
  const [maintenant] = useState(() => new Date())
  const [salle, setSalle] = useState(params.get('rejoindre') === '1')
  const e = useCollection('entretiens').find((x) => x.id === id)
  const c = useCollection('candidatures').find((x) => x.id === e?.candidatureId)
  const entreprise = useCollection('entreprises').find((x) => x.id === e?.entrepriseId)
  const offre = useCollection('offres').find((x) => x.id === e?.offreId)
  const etat = useEtatCandidature()
  if (!e || !c || !entreprise || !account) return <MessagePage type="404" />
  if (e.compteId !== account.id) return <MessagePage type="acces" />
  if (salle && peutRejoindre(e, maintenant))
    return (
      <SalleEntretien
        e={e}
        moi={account}
        estEntreprise={false}
        onQuitter={() => {
          setSalle(false)
          if (params.get('rejoindre')) setParams(new URLSearchParams(), { replace: true })
        }}
      />
    )
  return (
    <>
      <Ariane items={[{ label: t('ariane'), to: ROUTES.candidatures }, { label: t('titre') }]} />
      <div className="grid items-start gap-2 sm:gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Carte className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-titre-sm font-extrabold [overflow-wrap:anywhere] text-foreground">{t('titrePage', { offre: offre?.titre ?? '' })}</h1>
              <span className="text-sm text-muted-foreground">{entreprise.nom}</span>
            </div>
            <span className="flex flex-wrap gap-1.5">
              <BadgeCandidature etat={etat(c)} candidat />
              <BadgeEntretien e={e} />
            </span>
          </div>
          <FaitsEntretien e={e} />
          {e.statut === 'annule' && <Encadre ton="attention">{[t(e.annulePar === 'candidat' ? 'declinee' : 'annulee'), e.motif && tc('emploi.entretiens.notifications.motif', { motif: e.motif })].filter(Boolean).join(' ')}</Encadre>}
          {e.statut === 'termine' && <Encadre ton="info">{t('termine', { entreprise: entreprise.nom })}</Encadre>}
          <div className="flex flex-wrap gap-2">
            <ConfirmerEntretien e={e} entreprise={entreprise.nom} />
            {e.format === 'enLigne' && (e.statut === 'propose' || e.statut === 'confirme') && (
              <Button size="sm" disabled={!peutRejoindre(e, maintenant)} onClick={() => setSalle(true)}>
                <Video aria-hidden />
                {tc('emploi.entretiens.bureau')}
              </Button>
            )}
            <Button asChild size="sm" variant="secondary">
              <Lien to={ROUTES.candidatures}>{t('retour')}</Lien>
            </Button>
          </div>
          {e.format === 'enLigne' && e.statut === 'confirme' && !peutRejoindre(e, maintenant) && <p className="text-xs text-muted-foreground">{tc('emploi.entretiens.bureauAide')}</p>}
          <p className="text-xs text-muted-foreground">{t('proposeLe', { quand: formaterDate(e.proposeLe, 'dateHeure') })}</p>
        </Carte>
        <Carte className="gap-3">
          <TitreCarte niveau={2}>{t('echangesTitre', { entreprise: entreprise.nom })}</TitreCarte>
          <Conversation fil={{ entretienId: e.id }} ouvert={e.statut !== 'annule'} moi={account} nomMoi={e.candidatNom} />
        </Carte>
      </div>
    </>
  )
}
