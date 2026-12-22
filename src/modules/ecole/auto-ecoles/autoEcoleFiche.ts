import type { TFunction } from 'i18next'
import type { AutoEcole, PermisCode } from '@/shared/types'
import { lireDateFrancaise } from '@/shared/utils/dates'

/*
 * Logique de la fiche d'une auto-école (planches « Fiche auto-école ») :
 * onglets, listes fixes de la maquette (traduites à l'affichage) et
 * traduction des valeurs fixes des données de démonstration.
 */

type T = TFunction<'driving-schools'>

/** Les onglets de la fiche, dans l'ordre (le premier n'a pas de segment d'adresse). */
/** Les onglets de la fiche d'une auto-école (plus de « Tarifs », retiré le 2026-12-22 : les prix sont dans « Formations & Permis » et la page de chaque permis). */
export const ONGLETS_AUTO_ECOLE = ['', 'formations', 'planning', 'galerie', 'avis'] as const
export type OngletAutoEcole = (typeof ONGLETS_AUTO_ECOLE)[number]

/** Les onglets de la page d'un permis (le premier n'a pas de segment d'adresse). */
export const ONGLETS_PERMIS = ['', 'programme', 'conditions', 'tarifs', 'planning'] as const
export type OngletPermis = (typeof ONGLETS_PERMIS)[number]

/** L'ordre des permis à l'affichage. */
export const ORDRE_PERMIS: PermisCode[] = ['A', 'B', 'C', 'D', 'E']

/** Le prix d'un permis chez une auto-école (« Permis & tarifs » de son espace pro) ; absent : sur demande. */
export const prixDe = (a: Pick<AutoEcole, 'tarifs'>, code: PermisCode) => a.tarifs[code]

/** Les sessions d'une auto-école de la plus proche à la plus lointaine (dates des données, « 15 nov. 2026 »). */
export const parDate = <S extends { debut: string }>(sessions: S[]) => [...sessions].sort((x, y) => (lireDateFrancaise(x.debut)?.getTime() ?? 0) - (lireDateFrancaise(y.debut)?.getTime() ?? 0))

/** Les permis proposés par une auto-école, dans l'ordre A → E. */
export const permisDe = (a: Pick<AutoEcole, 'permis'>) => ORDRE_PERMIS.filter((c) => a.permis.includes(c))

/** Les types de formation (onglet Formations & Permis) ; chaque permis est une formation initiale. */
export const TYPES_FORMATION = ['tous', 'initial', 'refresher'] as const
export type TypeFormation = (typeof TYPES_FORMATION)[number]

/** Les jours d'une session : la valeur des données (en français) et la clé de son libellé traduit. */
export const JOURS_SESSION = [
  { valeur: 'Lun – Ven', cle: 'monFri' },
  { valeur: 'Lun – Sam', cle: 'monSat' },
  { valeur: 'Sam – Dim', cle: 'satSun' },
] as const

/** « Lun – Ven » → libellé traduit ; une autre valeur reste telle quelle. */
export function sessionDays(t: T, value: string) {
  const j = JOURS_SESSION.find((x) => x.valeur === value)
  return j ? t(`sessions.days.${j.cle}`) : value
}

/** « 08h – 12h » → horaires traduits. */
export function sessionHours(t: T, value: string) {
  const m = /^(\d{2})h – (\d{2})h$/.exec(value)
  return m ? t('sessions.hours', { from: m[1], to: m[2] }) : value
}

/** « ≈ 2 mois » → durée traduite. */
export function sessionDuration(t: T, value: string) {
  const m = /^≈ (\d+) mois$/.exec(value)
  return m ? t('sessions.duration', { count: Number(m[1]) }) : value
}

