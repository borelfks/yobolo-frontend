import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/shadcn/badge'
import type { Lieu, StatutLieu } from '@/modules/admin/referentiels/decoupage-geographique/hooks/useDecoupage'

/** Le statut d'un lieu : « Actif » (vert), « Désactivé » ou « Désactivé avec Centre » (gris), « Nouveau » (ambre). */
export function BadgeStatutLieu({ lieu, statut }: { lieu: Lieu; statut: StatutLieu }) {
  const { t } = useTranslation('admin-referentiels')
  if (!statut.actif) return <Badge variant="gray">{statut.herite ? t('geo.statut.desactiveAvec', { nom: statut.herite }) : t('geo.statut.desactive')}</Badge>
  if (lieu.nouveau) return <Badge variant="amber">{t('geo.statut.nouveau')}</Badge>
  return <Badge variant="green">{t('geo.statut.actif')}</Badge>
}
