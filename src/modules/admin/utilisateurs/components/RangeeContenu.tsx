import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { StatutModeration } from '@/modules/admin/types'

/**
 * Un contenu d'un compte (avis, commentaire, actualité, photo…) : son type,
 * son titre et son détail, son statut (« Visible » ou « Masqué ») et le bouton
 * qui le masque ou le rétablit. `voir` : un lien en plus (page publique).
 */
export function RangeeContenu({ type, titre, detail, statut, surBascule, voir }: { type: string; titre: string; detail: string; statut: StatutModeration; surBascule: () => Promise<void>; voir?: ReactNode }) {
  const { t } = useTranslation('admin-utilisateurs')
  const [envoi, setEnvoi] = useState(false)
  const masque = statut !== 'Visible'
  const basculer = async () => {
    setEnvoi(true)
    await surBascule()
    setEnvoi(false)
  }
  return (
    <Rangee
      debut={<Badge variant="blue">{type}</Badge>}
      titre={titre}
      detail={detail}
      fin={
        <>
          <Badge variant={masque ? 'gray' : 'green'}>{t(`moderation.${statut}`)}</Badge>
          <span className="flex gap-2">
            {voir}
            <Button variant="outline" size="sm" className="text-meta" loading={envoi} onClick={() => void basculer()}>
              {masque ? t('moderation.retablir') : t('moderation.masquer')}
            </Button>
          </span>
        </>
      }
    />
  )
}
