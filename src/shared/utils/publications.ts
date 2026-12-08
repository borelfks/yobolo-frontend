import type { MediaPublication, Publication } from '@/shared/types'

/*
 * Les médias d'une publication, lus par l'accueil et par « Mes favoris »
 * (un seul code).
 */

/** Les médias d'une publication : ceux joints par l'auteur, ou la photo d'une publication de départ. */
export const mediasDe = (p: Publication): MediaPublication[] => p.medias ?? (p.image ? [{ type: 'image', src: p.image, nom: '' }] : [])

/** La première image (ou l'affiche de la vidéo) : la vignette d'une publication. */
export const vignetteDe = (p: Publication) => {
  const m = mediasDe(p).find((x) => x.type === 'image' || x.type === 'video')
  return m?.type === 'video' ? m.affiche : m?.src
}
