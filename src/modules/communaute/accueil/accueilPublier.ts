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
/** Autant de photos et de vidéos que l'auteur veut ; et un document PDF facultatif. Taille de chaque fichier : */
export const MO = 1024 * 1024
export const LIMITES = { image: 10 * MO, video: 50 * MO, document: 10 * MO } as const
export const FORMATS = { image: 'image/jpeg,image/png,image/webp', video: 'video/mp4,video/webm,video/quicktime', document: 'application/pdf' } as const

/** L'état d'une publication pour son auteur. */
export type EtatPublication = 'enLigne' | 'brouillon' | 'masquee'
export const FILTRES_PUBLICATIONS = ['toutes', 'enLigne', 'brouillon', 'masquee'] as const
export type FiltrePublications = (typeof FILTRES_PUBLICATIONS)[number]
