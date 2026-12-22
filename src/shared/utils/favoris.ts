import type { FavoriteKind } from '@/shared/types'

/**
 * Les dossiers des favoris. Leurs noms sont des identifiants gardés dans la
 * base : on ne les change pas, seul leur affichage est traduit (`CLES_DOSSIERS`).
 */
export const DOSSIERS_FAVORIS = ['Mes consultants', 'Mes formations', 'Mes établissements', 'Mes offres', 'À comparer'] as const

/** La clé de traduction (namespace `common`) du nom de chaque dossier. */
export const CLES_DOSSIERS = {
  'Mes formations': 'favorites.folders.trainings',
  'Mes établissements': 'favorites.folders.institutions',
  'À comparer': 'favorites.folders.compare',
  'Mes offres': 'favorites.folders.offres',
  'Mes consultants': 'favorites.folders.consultants',
} as const

/** Le dossier proposé d'avance pour un genre de favori (« Choisir un dossier » le change). */
export const dossierParDefaut = (kind: FavoriteKind) => (kind === 'formation' || kind === 'permis' ? 'Mes formations' : kind === 'offre' ? 'Mes offres' : kind === 'consultant' || kind === 'formationConsultant' ? 'Mes consultants' : 'Mes établissements')
