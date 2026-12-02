import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/shadcn/badge'

const STATUTS = {
  Publiée: { cle: 'publiee', ton: 'green' },
  Publié: { cle: 'publie', ton: 'green' },
  Brouillon: { cle: 'brouillon', ton: 'gray' },
  Actif: { cle: 'actif', ton: 'green' },
  Inactif: { cle: 'inactif', ton: 'gray' },
  'En attente': { cle: 'enAttente', ton: 'amber' },
} as const
const estStatut = (s: string): s is keyof typeof STATUTS => s in STATUTS

/** Le statut d'une donnée (« Publiée », « Brouillon », « Actif »…), traduit, dans un badge de sa couleur. */
export function StatutBadge({ statut }: { statut: string }) {
  const { t } = useTranslation('pro')
  if (!estStatut(statut)) return <Badge variant="gray">{statut}</Badge>
  const s = STATUTS[statut]
  return <Badge variant={s.ton}>{t(`commun.statuts.${s.cle}`)}</Badge>
}
