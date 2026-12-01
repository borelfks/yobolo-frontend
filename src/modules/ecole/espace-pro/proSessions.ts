import type { SessionAutoEcole } from '@/shared/types'
import { JOURS_SESSION } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'

/*
 * Les sessions de permis d'une auto-école (Planning de son espace pro) : les
 * choix du formulaire et la lecture d'une session enregistrée. Les valeurs
 * restent en français dans les données (« Lun – Ven », « 08h – 12h », « ≈ 2 mois »).
 */

export { JOURS_SESSION }

/** Les heures proposées (de 6 h à 21 h). */
export const HEURES_SESSION = Array.from({ length: 16 }, (_, i) => String(i + 6).padStart(2, '0'))

/** Les durées proposées, en mois. */
export const DUREES_SESSION = ['1', '2', '3', '4', '5', '6']

/** Une session enregistrée → les valeurs du formulaire (jours, heure de début et de fin, durée en mois). */
export function lireSession(s: SessionAutoEcole) {
  const h = /^(\d{2})h – (\d{2})h$/.exec(s.horaires[1] ?? '')
  const d = /(\d+)/.exec(s.duree)
  const jours = JOURS_SESSION.map((j) => j.valeur).find((v) => v === s.horaires[0]) ?? JOURS_SESSION[0].valeur
  return { jours, de: h?.[1] ?? '08', a: h?.[2] ?? '12', duree: d?.[1] ?? '2' }
}
