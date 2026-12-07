import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/shadcn/badge'
import type { StatutConsultant } from '@/shared/types'
import { CLE_STATUT_CONSULTANT, TON_CONSULTANT } from '@/shared/utils/consultation'

/** La vérification d'un consultant par YIBOLO : « En attente de vérification », « Consultant vérifié », « Non validé ». */
export function BadgeConsultant({ statut }: { statut: StatutConsultant }) {
  const { t } = useTranslation()
  return <Badge variant={TON_CONSULTANT[statut]}>{t(`consultation.statuts.${CLE_STATUT_CONSULTANT[statut]}`)}</Badge>
}
