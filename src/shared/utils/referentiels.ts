/*
 * Les listes de référence tenues par l'administration (Référentiels) : un
 * élément peut être désactivé (`actif: false` : il n'est plus proposé) et
 * déplacé (`ordre`). Le site et l'admin les lisent de la même façon.
 */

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

/** Les éléments actifs d'une liste, dans l'ordre choisi par l'administration. */
export function actifsDansLOrdre<T extends object>(lignes: T[]) {
  return lignes
    .map((x, i) => ({ x, rang: rangDe(x, i, lignes.length) }))
    .filter(({ x }) => estActif(x))
    .sort((a, b) => a.rang - b.rang)
    .map(({ x }) => x)
}
