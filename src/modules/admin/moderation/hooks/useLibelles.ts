import { useTranslation } from 'react-i18next'
import { cleMotif, cleType } from '@/modules/admin/moderation/moderationRegles'

/**
 * Traduit à l'affichage les valeurs fixes des données (type de contenu,
 * motif de signalement) ; une valeur inconnue s'affiche telle quelle.
 */
export function useLibelles() {
  const { t } = useTranslation('admin-moderation')
  return {
    type: (type: string) => {
      const cle = cleType(type)
      return cle ? t(`types.${cle}`) : type
    },
    motif: (motif: string) => {
      const cle = cleMotif(motif)
      return cle ? t(`motifs.${cle}`) : motif
    },
  }
}
