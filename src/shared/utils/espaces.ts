/*
 * Les espaces d'une saisie (demande du 2026-12-28 : « trim et retire les
 * espaces dans les champs ») : quand on quitte un champ, les espaces du début
 * et de la fin sont retirés et ceux en double, à l'intérieur, n'en font plus
 * qu'un. Une zone de texte garde ses retours à la ligne (au plus une ligne vide).
 */

/** Une ligne : « ␣␣Jean␣␣␣Dupont␣ » → « Jean Dupont ». */
export const sansEspacesEnTrop = (texte: string) => texte.replace(/\s+/g, ' ').trim()

/** Un texte sur plusieurs lignes : chaque ligne nettoyée, au plus une ligne vide de suite. */
export const texteSansEspacesEnTrop = (texte: string) =>
  texte
    .split('\n')
    .map((l) => l.replace(/[^\S\n]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

/**
 * Remplace la valeur d'un champ comme si la personne l'avait tapée : React et
 * react-hook-form reçoivent l'événement `input` (le setter natif contourne le
 * suivi de valeur de React).
 */
export function remplacerValeur(champ: HTMLInputElement | HTMLTextAreaElement, valeur: string) {
  const proto = champ instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(champ, valeur)
  champ.dispatchEvent(new Event('input', { bubbles: true }))
}
