import type { StatistiqueJournaliere } from '@/shared/types'
import { evolution, fenetre, points, type Periode } from '@/shared/utils/periodes'

/** Les onglets des statistiques (segment de l'adresse ; Audience n'en a pas). */
export const ONGLETS_STATISTIQUES = ['audience', 'ecole', 'emploi', 'consultation', 'accueil', 'comptes'] as const
export type OngletStatistiques = (typeof ONGLETS_STATISTIQUES)[number]

export function estOngletStatistiques(v: string | undefined): v is OngletStatistiques {
  return ONGLETS_STATISTIQUES.some((o) => o === v)
}

export type Ligne = { nom: string; valeur: number }

/** Compte des éléments d'une liste par clé, du plus grand au plus petit. */
export function compter<T>(liste: T[], cle: (x: T) => string | undefined): Ligne[] {
  const n = new Map<string, number>()
  for (const x of liste) {
    const k = cle(x)
    if (k) n.set(k, (n.get(k) ?? 0) + 1)
  }
  return [...n.entries()].map(([nom, valeur]) => ({ nom, valeur })).sort((a, b) => b.valeur - a.valeur)
}

/** Somme d'une valeur par clé, du plus grand au plus petit. */
export function sommer<T>(liste: T[], cle: (x: T) => string | undefined, valeur: (x: T) => number): Ligne[] {
  const n = new Map<string, number>()
  for (const x of liste) {
    const k = cle(x)
    if (k) n.set(k, (n.get(k) ?? 0) + valeur(x))
  }
  return [...n.entries()].map(([nom, v]) => ({ nom, valeur: v })).sort((a, b) => b.valeur - a.valeur)
}

/** Les `n` premières lignes et le reste (null s'il n'y a pas de reste). */
export function premiers(lignes: Ligne[], n: number): { lignes: Ligne[]; reste: { nombre: number; valeur: number } | null } {
  if (lignes.length <= n + 1) return { lignes, reste: null }
  const autres = lignes.slice(n)
  return { lignes: lignes.slice(0, n), reste: { nombre: autres.length, valeur: autres.reduce((s, l) => s + l.valeur, 0) } }
}

type Champ = Exclude<keyof StatistiqueJournaliere, 'id' | 'date'>

/**
 * Une série des chiffres du jour sur la période : total, évolution sur la
 * période d'avant, points du graphique (par semaine au-delà de 30 jours) et
 * valeurs jour par jour.
 */
export function serieJournaliere(stats: StatistiqueJournaliere[], champ: Champ, periode: Periode) {
  const f = fenetre(periode)
  const parJour = new Map(stats.map((s) => [s.date, s[champ]]))
  const dans = (debut: string, fin: string) => stats.filter((s) => s.date >= debut && s.date <= fin)
  const jours = dans(f.debut, f.fin)
  const total = jours.reduce((t, s) => t + s[champ], 0)
  const avant = dans(f.debutAvant, f.finAvant).reduce((t, s) => t + s[champ], 0)
  return { total, evolution: evolution(total, avant), points: points(periode, (j) => parJour.get(j) ?? 0), jours: jours.map((s) => ({ date: s.date, valeur: s[champ] })) }
}

/** Le jour (AAAA-MM-JJ) d'une date ISO ou d'un jour. */
export const jour = (date: string) => date.slice(0, 10)
