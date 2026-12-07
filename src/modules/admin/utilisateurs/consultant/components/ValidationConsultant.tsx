import { useTranslation } from 'react-i18next'
import type { Expert } from '@/shared/types'
import { statutConsultant } from '@/shared/utils/consultation'
import { BoutonsDecision } from '@/modules/admin/utilisateurs/components/BoutonsDecision'
import { useValidationInscription } from '@/modules/admin/utilisateurs/hooks/useValidationInscription'

/**
 * Les boutons de validation de l'en-tête d'une fiche de consultant inscrit :
 * « Valider le consultant » (en attente ou refusé) et « Refuser » (en attente
 * ou validé), qui demande le motif dans une fenêtre.
 */
export function BoutonsValidationConsultant({ x }: { x: Expert }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'consultants' })
  const { valider, refuser } = useValidationInscription()
  const statut = statutConsultant(x)
  return (
    <BoutonsDecision
      etat={statut === 'Validé' ? 'valide' : statut === 'Refusé' ? 'refuse' : 'attente'}
      textes={{ valider: t('valider'), refuser: t('refuser'), refusTitre: t('refusTitre', { nom: x.nom }), refusTexte: t('refusTexte') }}
      onValider={() => valider({ genre: 'consultant', ligne: x })}
      onRefuser={(motif) => refuser({ genre: 'consultant', ligne: x }, motif)}
    />
  )
}
