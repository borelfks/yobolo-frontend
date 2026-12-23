import type { ConsultantResume } from '@/data/hooks'
import type { ServiceConsultant } from '@/shared/types'
import { EXPERIENCES_CONSULTANT, modesDe } from '@/shared/utils/consultation'

/*
 * La liste « Consultation » (canevas, page 4) : le gabarit des listes d'écoles.
 * Deux vues en pilules (Consultants, Formations), la recherche, des filtres à
 * cocher, le tri et la pagination, tout dans l'adresse. Pas de prix sur les
 * vignettes (décision du 2026-12-10) ; le prix sert seulement de filtre.
 */

export const PAR_PAGE_CONSULTANTS = 10

export const VUES = ['consultants', 'formations'] as const
export type VueConsultation = (typeof VUES)[number]

/** Les filtres de la vue Consultants (`?type=formation&ville=Douala`) et de la vue Formations. */
export const FILTRES_CONSULTANTS = ['type', 'domaine', 'mode', 'region', 'ville', 'langue', 'prix'] as const
export type FiltreConsultant = (typeof FILTRES_CONSULTANTS)[number]
export const FILTRES_FORMATIONS = ['format', 'domaine', 'mode', 'region', 'ville', 'langue'] as const
export type FiltreFormation = (typeof FILTRES_FORMATIONS)[number]

export const TRIS_CONSULTANTS = ['note', 'experience', 'nom'] as const
export type TriConsultants = (typeof TRIS_CONSULTANTS)[number]

/** Les tranches du filtre « Prix » (prix de départ d'un consultant). */
export const TRANCHES_PRIX = ['moins25', 'de25a50', 'plus50'] as const
export type TranchePrix = (typeof TRANCHES_PRIX)[number]
export const tranchePrix = (n: number): TranchePrix => (n < 25000 ? 'moins25' : n <= 50000 ? 'de25a50' : 'plus50')

/** Une formation de la vue « Formations », avec son consultant. */
export type FormationConsultant = { s: ServiceConsultant; c: ConsultantResume }

/** Les modes d'un consultant : ceux de ses services, ou à défaut ceux de son profil. */
export const modesDuConsultant = (c: ConsultantResume) => (c.services.length ? modesDe(c.services) : (c.modes ?? []))

export function valeursConsultant(c: ConsultantResume, f: FiltreConsultant): string[] {
  if (f === 'type') return [...new Set(c.services.map((s) => s.type))]
  if (f === 'domaine') return c.domainesNoms
  if (f === 'mode') return modesDuConsultant(c)
  if (f === 'region') return c.region ? [c.region] : []
  if (f === 'ville') return [c.ville]
  if (f === 'langue') return c.langues ?? []
  return c.prixMin ? [tranchePrix(c.prixMin)] : []
}

export function valeursFormation({ s, c }: FormationConsultant, f: FiltreFormation): string[] {
  if (f === 'format') return [s.format ?? 'formation']
  if (f === 'domaine') return c.domainesNoms
  if (f === 'mode') return s.modes
  if (f === 'region') return c.region ? [c.region] : []
  if (f === 'ville') return [c.ville]
  return c.langues ?? []
}

/** Le texte dans lequel cherche la recherche. */
export const texteConsultant = (c: ConsultantResume) => [c.nom, c.titre ?? '', c.ville, c.apropos ?? '', ...c.domainesNoms, ...c.services.map((s) => s.titre)].join(' ').toLowerCase()
export const texteFormation = ({ s, c }: FormationConsultant) => [s.titre, s.description, c.nom, ...c.domainesNoms].join(' ').toLowerCase()

const rangExperience = (c: ConsultantResume) => (EXPERIENCES_CONSULTANT as readonly string[]).indexOf(c.experience ?? '')

export function trierConsultants<T extends ConsultantResume>(liste: T[], tri: TriConsultants): T[] {
  if (tri === 'nom') return liste.toSorted((a, b) => a.nom.localeCompare(b.nom))
  if (tri === 'experience') return liste.toSorted((a, b) => rangExperience(b) - rangExperience(a) || b.note - a.note)
  return liste.toSorted((a, b) => b.note - a.note || b.nbAvis - a.nbAvis || a.nom.localeCompare(b.nom))
}
