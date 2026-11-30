/*
 * Le contact laissé dans le formulaire « Vous ne trouvez pas votre réponse ? » :
 * un e-mail, ou un téléphone, avec l'indicatif du pays choisi à côté du champ.
 */

/** L'indicatif proposé d'abord (Cameroun). */
export const INDICATIF_PAR_DEFAUT = '+237'

/** Vrai si le texte est un numéro sans indicatif (chiffres, espaces, tirets…) : la liste des indicatifs s'affiche. */
export const estNumeroLocal = (texte: string) => /^[\d\s().-]+$/.test(texte.trim()) && /\d/.test(texte)

/** Vrai pour un e-mail, ou un téléphone de 8 à 15 chiffres (avec ou sans « + »). */
export function contactValide(texte: string) {
  const v = texte.trim()
  if (v.includes('@')) return /^\S+@\S+\.\S+$/.test(v)
  const chiffres = v.replace(/\D/g, '').length
  return /^\+?[\d\s().-]+$/.test(v) && chiffres >= 8 && chiffres <= 15
}

/** Le contact enregistré : un numéro local reçoit l'indicatif choisi (« +241 06 12 34 56 »). */
export const contactComplet = (texte: string, indicatif: string) => (estNumeroLocal(texte) ? `${indicatif} ${texte.trim()}` : texte.trim())
