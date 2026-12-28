import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import { useCandidatureVerifiee, usePhotoPro } from '@/data/hooks'
import { BadgeCandidature, BadgeVerifie } from '@/shared/blocs/BadgesEmploi'
import { Portrait } from '@/shared/blocs/Rangees'
import type { Candidature } from '@/shared/types'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'

/** Le candidat en tête des pages d'un entretien : sa photo, son nom, l'offre, l'état de sa candidature, « Profil vérifié ». */
export function EnTeteCandidat({ c, offre }: { c: Candidature; offre?: string }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens' })
  const compte = useCollection('comptes').find((x) => x.id === c.compteId)
  const photoPro = usePhotoPro()
  const verifiee = useCandidatureVerifiee()
  const etat = useEtatCandidature()
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Portrait src={photoPro(compte)} civilite={compte?.civilite} taille="grande" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <b className="text-lg text-foreground">{c.nom}</b>
        {offre && <span className="text-sm [overflow-wrap:anywhere] text-muted-foreground">{t('candidaturePour', { offre })}</span>}
        <span className="flex flex-wrap gap-1.5">
          <BadgeCandidature etat={etat(c)} />
          {verifiee(c) && <BadgeVerifie />}
        </span>
      </div>
    </div>
  )
}

