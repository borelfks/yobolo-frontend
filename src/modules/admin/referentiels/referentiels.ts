import i18next from '@/i18n'
import { data, type CollectionName, type Collections } from '@/data'

/**
 * Logique commune aux référentiels (listes et découpage géographique).
 *
 * Deux champs facultatifs s'ajoutent aux éléments sans toucher aux types
 * partagés : `actif: false` (désactivé : n'est plus proposé) et `ordre`
 * (rang choisi avec « Monter » / « Descendre »). On les lit toujours avec une
 * vérification de propriété.
 */
export type Supplement = { actif?: boolean; ordre?: number }

/** Les onglets des référentiels, dans l'ordre du canevas (le premier n'a pas de segment d'adresse) ; puis « Découpage géographique ». */
export const ONGLETS_REFERENTIELS = ['expertise', 'sujets', 'formations', 'diplomes', 'permis', 'emploi', 'galerie'] as const
export type OngletReferentiel = (typeof ONGLETS_REFERENTIELS)[number]
export const estOngletReferentiel = (x: string | undefined): x is OngletReferentiel => ONGLETS_REFERENTIELS.some((o) => o === x)

/** Les listes simples (un tableau chacune) : domaines d'activité, sujets, diplômes, permis, titres des albums (établissements, auto-écoles). */
export const LISTES = ['expertise', 'sujets', 'diplomes', 'permis', 'galerie', 'galerieAuto', 'langues'] as const
export type OngletListe = (typeof LISTES)[number]

/** La table de chaque liste. */
export const COLLECTION_LISTE = {
  expertise: 'domainesExpertise',
  sujets: 'sujetsPublication',
  diplomes: 'diplomes',
  permis: 'permis',
  galerie: 'rubriquesGalerie',
  galerieAuto: 'rubriquesGalerie',
  langues: 'languesEmploi',
} as const satisfies Record<OngletListe, CollectionName>

/** `data.update` qui accepte aussi `actif` et `ordre`. */
export function mettreAJour<K extends CollectionName>(collection: K, id: string, patch: Partial<Collections[K]> & Supplement) {
  return data.update(collection, id, patch)
}

/** « Yaoundé » → « yaounde » : pour comparer sans accents ni majuscules. */
export function sansAccent(texte: string) {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/** « Appel d’offres » → « appel-d-offres » : identifiant lisible d'un nouvel élément. */
export function enSlug(texte: string) {
  return sansAccent(texte)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Les textes du journal sont des données : toujours écrits en français, quelle que soit la langue de l'écran. */
export const journalFr = () => i18next.getFixedT('fr', 'admin-referentiels')

