import { parseISO, subDays } from 'date-fns'
import { jourISO } from '@/shared/utils/dates'

/** Les périodes des statistiques : 7 jours, 30 jours, 6 mois (182 jours), 12 mois (365 jours). */
export const PERIODES = ['7', '30', '182', '365'] as const
export type Periode = (typeof PERIODES)[number]

/** Le dernier jour des données de démonstration (les fausses données s'arrêtent le 27 novembre 2026). */
export const AUJOURDHUI = '2026-11-27'


/** Les jours (AAAA-MM-JJ) d'une période qui finit aujourd'hui, et ceux de la période d'avant (pour l'évolution). */
export function fenetre(periode: Periode, fin = AUJOURDHUI) {
  const n = Number(periode)
  const jour = (decalage: number) => jourISO(subDays(parseISO(fin), decalage))
  return { debut: jour(n - 1), fin, debutAvant: jour(2 * n - 1), finAvant: jour(n) }
}

/** Évolution en % d'une période sur l'autre, à une décimale (0 si l'autre est vide). */
export function evolution(actuel: number, avant: number) {
  return avant ? Math.round(((actuel - avant) / avant) * 1000) / 10 : 0
}

export type Point = { date: string; valeur: number; /** « Semaine du … » au-delà de 30 jours. */ semaine: boolean }

/**
 * Les valeurs par jour d'une période, regroupées par semaine au-delà de 30
 * jours (comme le canevas). `parJour` : valeur d'un jour (AAAA-MM-JJ).
 */
export function points(periode: Periode, parJour: (jour: string) => number, fin = AUJOURDHUI): Point[] {
  const n = Number(periode)
  const jours = Array.from({ length: n }, (_, i) => jourISO(subDays(parseISO(fin), n - 1 - i)))
  if (n <= 30) return jours.map((date) => ({ date, valeur: parJour(date), semaine: false }))
  const out: Point[] = []
  for (let i = 0; i < jours.length; i += 7) {
    const semaine = jours.slice(i, i + 7)
    out.push({ date: semaine[0] ?? '', valeur: semaine.reduce((s, j) => s + parJour(j), 0), semaine: true })
  }
  return out
}
