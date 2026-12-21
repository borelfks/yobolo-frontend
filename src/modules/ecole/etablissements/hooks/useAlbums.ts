import { useTranslation } from 'react-i18next'
import { useMedias, useRubriquesGalerie } from '@/data/hooks'

/**
 * Les albums de la galerie d'une école : un par titre (Profil › Médias), dans
 * l'ordre de l'admin ; un titre retiré de la liste range ses médias dans
 * « Autres ». Les albums vides ne sont pas montrés.
 */
export function useAlbums(id: string, pour: 'etablissement' | 'auto-ecole') {
  const { t } = useTranslation('schools')
  const rubriques = useRubriquesGalerie(pour)
  const medias = useMedias(id)
  const connus = new Set(rubriques.map((r) => r.id))
  return [
    ...rubriques.map((r) => ({ id: r.id, nom: r.nom, medias: medias.filter((m) => m.rubrique === r.id) })),
    { id: 'autres', nom: t('fiche.galerie.autres'), medias: medias.filter((m) => !connus.has(m.rubrique)) },
  ].filter((a) => a.medias.length > 0)
}
