import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/shadcn/badge'
import type { StatutModeration } from '@/shared/types'
import { CLES_STATUT } from '@/modules/admin/moderation/moderationRegles'

/** Le statut d'un contenu modéré : « Visible » en vert, « Masqué(e) » en gris. */
export function BadgeStatut({ statut }: { statut: StatutModeration }) {
  const { t } = useTranslation('admin-moderation')
  return <Badge variant={statut === 'Visible' ? 'green' : 'gray'}>{t(`statuts.${CLES_STATUT[statut]}`)}</Badge>
}
