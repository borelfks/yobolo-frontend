import type { MediaPublication, Publication } from '@/shared/types'

/*
 * Publier (consultants vérifiés, décision du 2026-12-08, inspiré de
 * yibolo-client) : les limites d'une publication et de ses médias.
 */

/** Titre facultatif ; texte obligatoire pour publier. */
export const TITRE_MAX = 150
export const TEXTE_MAX = 5000
/** De 1 à 3 domaines, 5 sujets au plus. */
export const DOMAINES_MAX = 3
export const SUJETS_MAX = 5
/** Jusqu'à 4 images, ou une vidéo ; et un document PDF facultatif. */
export const IMAGES_MAX = 4
export const MO = 1024 * 1024
export const LIMITES = { image: 10 * MO, video: 50 * MO, document: 10 * MO } as const
export const FORMATS = { image: 'image/jpeg,image/png,image/webp', video: 'video/mp4,video/webm,video/quicktime', document: 'application/pdf' } as const

/** Les médias d'une publication : ceux joints par l'auteur, ou la photo d'une publication de départ. */
export const mediasDe = (p: Publication): MediaPublication[] => p.medias ?? (p.image ? [{ type: 'image', src: p.image, nom: '' }] : [])

/** La première image (ou l'affiche de la vidéo) : la vignette d'une publication. */
export const vignetteDe = (p: Publication) => {
  const m = mediasDe(p).find((x) => x.type === 'image' || x.type === 'video')
  return m?.type === 'video' ? m.affiche : m?.src
}

/** L'état d'une publication pour son auteur. */
export type EtatPublication = 'enLigne' | 'brouillon' | 'masquee'
export const FILTRES_PUBLICATIONS = ['toutes', 'enLigne', 'brouillon', 'masquee'] as const
export type FiltrePublications = (typeof FILTRES_PUBLICATIONS)[number]
