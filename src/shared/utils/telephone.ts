import { getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min'

/*
 * Les numéros de téléphone, avec libphonenumber-js (données de Google) :
 * reconnaître, vérifier et mettre en forme. Seuls les numéros camerounais
 * sont acceptés pour l'instant. Fichier commun au front et à l'admin.
 */

/** Le pays des numéros acceptés. */
export const PAYS_TELEPHONE: CountryCode = 'CM'

/** Son indicatif, affiché à gauche des champs : « +237 ». */
export const INDICATIF = `+${getCountryCallingCode(PAYS_TELEPHONE)}`

const lire = (saisie: string) => parsePhoneNumberFromString(saisie.trim(), PAYS_TELEPHONE)

/** Vrai pour un numéro camerounais valide (« 690 12 34 56 », « +237 690123456 », un fixe en 2…) ; un 0 devant ou un autre pays est refusé. */
export function numeroValide(saisie: string) {
  const numero = lire(saisie)
  return Boolean(numero && numero.country === PAYS_TELEPHONE && numero.isValid())
}

/** Les chiffres du numéro, sans indicatif (« +237 690 12 34 56 » → « 690123456 »). */
export function chiffresDuNumero(saisie: string) {
  return lire(saisie)?.nationalNumber ?? saisie.replace(/\D/g, '')
}

/** « 690123456 » → « 690 12 34 56 » : 3 chiffres puis des paires (forme du canevas). */
function grouper(chiffres: string) {
  return [chiffres.slice(0, 3), ...(chiffres.slice(3).match(/\d{1,2}/g) ?? [])].filter(Boolean).join(' ')
}

/** Le numéro sans indicatif, pour un champ qui affiche « +237 » à côté : « 690 12 34 56 ». */
export const numeroLocal = (saisie: string) => grouper(chiffresDuNumero(saisie))

/** Le numéro au format des données : « +237 690 12 34 56 ». */
export const formaterNumero = (saisie: string) => `${INDICATIF} ${numeroLocal(saisie)}`

/** Un numéro saisi, mis au format des données s'il est valide (sinon laissé tel quel). */
export const numeroPropre = (saisie: string) => (numeroValide(saisie) ? formaterNumero(saisie) : saisie.trim())

/** « +237 690 12 34 56 » → « +237 6•• •• •• 56 » : reconnaissable sans être affiché en entier (espaces insécables). */
export function masquerNumero(telephone: string) {
  const c = chiffresDuNumero(telephone)
  if (!numeroValide(telephone)) return telephone
  return `${INDICATIF} ${c.slice(0, 1)}•• •• •• ${c.slice(-2)}`.replace(/ /g, ' ')
}
