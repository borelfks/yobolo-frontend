import { formaterNumero, numeroValide } from '@/shared/utils/telephone'

/*
 * Le contact laissé dans le formulaire « Vous ne trouvez pas votre réponse ? » :
 * un e-mail, ou un téléphone camerounais (vérifié par libphonenumber-js).
 */

/** Vrai si le texte est un numéro (chiffres, espaces, « + »…) : la case « +237 » s'affiche à côté. */
export const estNumero = (texte: string) => /^\+?[\d\s().-]+$/.test(texte.trim()) && /\d/.test(texte)

/** Vrai pour un e-mail, ou un numéro camerounais valide. */
export function contactValide(texte: string) {
  const v = texte.trim()
  if (v.includes('@')) return /^\S+@\S+\.\S+$/.test(v)
  return numeroValide(v)
}

/** Le contact enregistré : un numéro au format des données (« +237 690 12 34 56 »), un e-mail tel quel. */
export const contactComplet = (texte: string) => (estNumero(texte) && numeroValide(texte) ? formaterNumero(texte) : texte.trim())
