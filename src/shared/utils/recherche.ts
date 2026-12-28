/*
 * La recherche dans une longue liste (villes, domaines, filières) : sans
 * accents ni majuscules, stricte (l'option contient le texte tapé), et par
 * mots-clés (une filière se trouve aussi par ses spécialités, ses options et
 * son domaine, demande du 2026-12-28).
 */

/** Un mot qui mène à une option sans être son nom : le texte cherché et ce qu'on montre sous l'option (« Spécialité : Banque et Finance »). */
export type MotCle = { texte: string; libelle: string }

/** Un texte sans accents ni majuscules : « ngaoundere » trouve « Ngaoundéré ». */
export const simplifier = (texte: string) => texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

/** Ce que la liste cherche pour une option (la `value` de cmdk) : son nom, ses mots-clés et sa valeur, qui la rend unique. */
export const valeurCherchee = (libelle: string, valeur: string, motsCles: MotCle[] = []) => [libelle, ...motsCles.map((m) => m.texte), valeur].join(' | ')

/** Le filtre de cmdk : l'option contient le texte tapé. */
export const filtreStrict = (valeur: string, texte: string) => (simplifier(valeur).includes(simplifier(texte)) ? 1 : 0)

/** Le mot-clé qui a fait trouver une option, quand ce n'est pas son nom : il s'affiche sous elle. */
export function motCleTrouve(libelle: string, motsCles: MotCle[] | undefined, texte: string) {
  const cherche = simplifier(texte)
  if (!cherche || simplifier(libelle).includes(cherche)) return undefined
  return motsCles?.find((m) => simplifier(m.texte).includes(cherche))?.libelle
}
