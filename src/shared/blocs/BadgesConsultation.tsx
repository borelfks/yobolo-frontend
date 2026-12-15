import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/shadcn/badge'
import type { PaiementConsultation, StatutConsultant, StatutDemande, StatutMission, StatutRendezVous } from '@/shared/types'
import { CLE_STATUT_CONSULTANT, TON_CONSULTANT } from '@/shared/utils/consultation'
import { TON_DEMANDE, TON_MISSION, TON_PAIEMENT, TON_RDV } from '@/shared/utils/reservations'
import { TON_SESSION, type EtatSession } from '@/shared/utils/formations'

/** La vérification d'un consultant par YIBOLO : « En attente de vérification », « Consultant vérifié », « Non validé ». */
export function BadgeConsultant({ statut }: { statut: StatutConsultant }) {
  const { t } = useTranslation()
  return <Badge variant={TON_CONSULTANT[statut]}>{t(`consultation.statuts.${CLE_STATUT_CONSULTANT[statut]}`)}</Badge>
}

/** Un rendez-vous : « À payer » (ambre), « Confirmé » (bleu), « Terminé » (vert), « Annulé » (gris). */
export function BadgeRendezVous({ statut }: { statut: StatutRendezVous }) {
  const { t } = useTranslation()
  return <Badge variant={TON_RDV[statut]}>{t(`consultation.statutsRdv.${statut}`)}</Badge>
}

/** Une demande de consultation : « Envoyée », « Acceptée », « Refusée ». */
export function BadgeDemande({ statut }: { statut: StatutDemande }) {
  const { t } = useTranslation()
  return <Badge variant={TON_DEMANDE[statut]}>{t(`consultation.statutsDemande.${statut}`)}</Badge>
}

/** Un paiement : « Payé », « Remboursé ». */
export function BadgePaiement({ statut }: { statut: PaiementConsultation['statut'] }) {
  const { t } = useTranslation()
  return <Badge variant={TON_PAIEMENT[statut]}>{t(`consultation.statutsPaiement.${statut}`)}</Badge>
}

/** Une mission : « Proposition à valider », « Modification demandée », « En cours », « Fin à confirmer », « Terminée », « Refusée ». */
export function BadgeMission({ statut }: { statut: StatutMission }) {
  const { t } = useTranslation()
  return <Badge variant={TON_MISSION[statut]}>{t(`consultation.statutsMission.${statut}`)}</Badge>
}

/** Une session de formation : « À venir » (bleu), « En cours » (vert), « Terminée » (gris), « Annulée » (rouge). */
export function BadgeSession({ etat }: { etat: EtatSession }) {
  const { t } = useTranslation()
  return <Badge variant={TON_SESSION[etat]}>{t(`consultation.statutsSession.${etat}`)}</Badge>
}
