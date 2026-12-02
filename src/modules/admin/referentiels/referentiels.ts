import i18next from '@/i18n'
import { data, type CollectionName, type Collections } from '@/modules/admin/donnees'
import { format } from 'date-fns'

/**
 * Logique commune aux référentiels (listes et découpage géographique).
 *
 * Deux champs facultatifs s'ajoutent aux éléments sans toucher aux types
 * partagés : `actif: false` (désactivé : n'est plus proposé) et `ordre`
 * (rang choisi avec « Monter » / « Descendre »). On les lit toujours avec une
 * vérification de propriété.
 */
export type Supplement = { actif?: boolean; ordre?: number }

/** Les onglets « listes » (10.1 à 10.5), dans l'ordre du canevas ; le premier n'a pas de segment d'adresse. */
export const ONGLETS_LISTES = ['expertise', 'sujets', 'domaines', 'diplomes', 'permis'] as const
export type OngletListe = (typeof ONGLETS_LISTES)[number]

export const estOngletListe = (x: string | undefined): x is OngletListe => ONGLETS_LISTES.some((o) => o === x)

/** La table de chaque liste. */
export const COLLECTION_LISTE = {
  expertise: 'domainesExpertise',
  sujets: 'sujetsPublication',
  domaines: 'domaines',
  diplomes: 'diplomes',
  permis: 'permis',
} as const satisfies Record<OngletListe, CollectionName>

/** Vrai sauf si l'élément porte `actif: false`. */
export function estActif(x: object) {
  return !('actif' in x && x.actif === false)
}

/**
 * Rang d'un élément dans sa liste : `ordre` s'il a été déplacé, sinon sa
 * place dans les données comptée depuis la fin (négative). Ce rang ne bouge
 * pas quand un élément est ajouté en tête de la table.
 */
export function rangDe(x: object, index: number, total: number) {
  return 'ordre' in x && typeof x.ordre === 'number' ? x.ordre : index - total
}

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

/** « Aujourd’hui, 10:42 » : le moment d'une ligne du journal (même forme que les lignes de départ). */
export function maintenantJournal() {
  return journalFr()('journal.quand', { heure: format(new Date(), 'HH:mm') })
}
