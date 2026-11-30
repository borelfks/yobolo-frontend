/**
 * Vérification du téléphone par code (OTP), comme dans yibolo-client. Sans
 * serveur, le code ne peut pas partir par SMS ni WhatsApp : il est tiré au
 * hasard dans le navigateur et affiché à l'écran (démonstration).
 */

/** Longueur du code et délai avant de pouvoir en redemander un. */
export const LONGUEUR_CODE = 6
export const DELAI_RENVOI = 60

/** Un code à 6 chiffres, au hasard. */
export function nouveauCode() {
  return String((crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % 10 ** LONGUEUR_CODE).padStart(LONGUEUR_CODE, '0')
}
