import type { Talent } from '@/data/hooks'
import type { Offre } from '@/shared/types'
import { ROUTES } from '@/shared/utils/routes'

/*
 * La recherche de talents de l'entreprise (canevas « Talents ») : les filtres
 * des listes (pilules à cocher, dans l'adresse), la disponibilité en pilules
 * du haut, la recherche et le tri.
 */

export const PAR_PAGE_TALENTS = 12

export const FILTRES_TALENTS = ['domaine', 'niveau', 'experience', 'contrat', 'region', 'ville'] as const
export type FiltreTalent = (typeof FILTRES_TALENTS)[number]

export const TRIS_TALENTS = ['notes', 'recents', 'nom'] as const
export type TriTalents = (typeof TRIS_TALENTS)[number]

export const DISPOS = ['disponibles', 'ecoute'] as const
export type Dispo = (typeof DISPOS)[number]

/** « Disponible » (tout de suite ou bientôt) ou « À l'écoute » (en poste). */
export const dispoDe = (t: Talent): Dispo => (t.profil.disponibilite === 'enPoste' ? 'ecoute' : 'disponibles')

/** Les valeurs d'un talent pour un filtre ; `domainesNoms` : les noms de ses domaines. */
export function valeursTalent(t: Talent & { domainesNoms: string[] }, f: FiltreTalent): string[] {
  if (f === 'domaine') return t.domainesNoms
  if (f === 'niveau') return t.profil.niveau ? [t.profil.niveau] : []
  if (f === 'experience') return t.profil.experience ? [t.profil.experience] : []
  if (f === 'contrat') return t.profil.contrats
  if (f === 'region') return t.compte.region ? [t.compte.region] : []
  return [...new Set([...(t.compte.ville ? [t.compte.ville] : []), ...t.profil.villes])]
}

/** Le texte dans lequel cherche la recherche : nom, métiers, spécialités, domaines, compétences, outils, villes. */
export const texteTalent = (t: Talent & { domainesNoms: string[] }) => [t.compte.name, ...t.profil.metiers, ...t.profil.specialites, ...t.domainesNoms, ...t.profil.competences, ...(t.profil.outils ?? []), ...t.profil.villes].join(' ').toLowerCase()

export function trierTalents<T extends Talent>(liste: T[], tri: TriTalents) {
  const copie = [...liste]
  if (tri === 'nom') return copie.sort((a, b) => a.compte.name.localeCompare(b.compte.name))
  if (tri === 'recents') return copie.sort((a, b) => (b.profil.le ?? '').localeCompare(a.profil.le ?? ''))
  return copie.sort((a, b) => b.note - a.note || b.avis - a.avis || a.compte.name.localeCompare(b.compte.name))
}

/**
 * « Profils suggérés par YIBOLO » pour une offre : les talents filtrés sur ses
 * domaines (`domainesNoms`) et son type d'offre, avec l'offre dans l'adresse
 * (`offre`) pour le rappeler en tête de la liste.
 */
export function talentsPourOffre(o: Pick<Offre, 'id' | 'contrat'>, domainesNoms: string[]) {
  const p = new URLSearchParams()
  domainesNoms.forEach((d) => p.append('domaine', d))
  p.set('contrat', o.contrat)
  p.set('offre', o.id)
  return `${ROUTES.entreprise.talents}?${p.toString()}`
}
