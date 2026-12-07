import { useTranslation } from 'react-i18next'
import type { Entreprise } from '@/shared/types'
import { BoutonsDecision } from '@/modules/admin/utilisateurs/components/BoutonsDecision'
import { useValidationInscription } from '@/modules/admin/utilisateurs/hooks/useValidationInscription'

/**
 * Les boutons de validation de l'en-tête d'une fiche d'entreprise : « Valider
 * l'entreprise » (en attente ou refusée) et « Refuser » (en attente ou
 * validée), qui demande le motif dans une fenêtre.
 */
export function BoutonsValidation({ entreprise }: { entreprise: Entreprise }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprises' })
  const { valider, refuser } = useValidationInscription()
  return (
    <BoutonsDecision
      etat={entreprise.statut === 'Validée' ? 'valide' : entreprise.statut === 'Refusée' ? 'refuse' : 'attente'}
      textes={{ valider: t('valider'), refuser: t('refuser'), refusTitre: t('refusTitre', { nom: entreprise.nom }), refusTexte: t('refusTexte') }}
      onValider={() => valider({ genre: 'entreprise', ligne: entreprise })}
      onRefuser={(motif) => refuser({ genre: 'entreprise', ligne: entreprise }, motif)}
    />
  )
}
