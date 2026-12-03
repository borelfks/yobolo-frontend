import type { OffreResumee } from '@/data/hooks'
import type { TypeContrat } from '@/shared/types'

/*
 * La liste des offres d'une personne (canevas « Emploi : les offres ») : les
 * mêmes filtres que les listes d'écoles (pilules à cocher, dans l'adresse),
 * les contrats en pilules du haut, la recherche et le tri.
 */

/** Les offres par page. */
export const PAR_PAGE_OFFRES = 12

/** Les filtres à cocher (`?ville=Douala&niveau=licence`). */
export const FILTRES_OFFRES = ['ville', 'domaine', 'niveau', 'experience', 'mode'] as const
export type FiltreOffre = (typeof FILTRES_OFFRES)[number]

export const TRIS_OFFRES = ['recentes', 'limite', 'salaire'] as const
export type TriOffres = (typeof TRIS_OFFRES)[number]

/** Les valeurs d'une offre pour un filtre (valeurs techniques : la ville, l'identifiant du domaine, la clé du niveau…). */
export function valeursOffre(o: OffreResumee, f: FiltreOffre): string[] {
  if (f === 'ville') return [o.ville]
  if (f === 'domaine') return o.domaineNom ? [o.domaineNom] : []
  if (f === 'niveau') return [o.niveau]
  if (f === 'experience') return [o.experience]
  return [o.mode]
}

/** Le texte dans lequel cherche la recherche : poste, entreprise, compétences, lieu, domaine. */
export const texteOffre = (o: OffreResumee) => [o.titre, o.entreprise.nom, o.entreprise.sigle ?? '', o.ville, o.quartier ?? '', o.domaineNom, ...o.competences].join(' ').toLowerCase()

export function trierOffres(liste: OffreResumee[], tri: TriOffres) {
  const copie = [...liste]
  if (tri === 'limite') return copie.sort((a, b) => a.dateLimite.localeCompare(b.dateLimite))
  if (tri === 'salaire') return copie.sort((a, b) => (b.salaireMax ?? b.salaireMin ?? 0) - (a.salaireMax ?? a.salaireMin ?? 0))
  return copie.sort((a, b) => b.le.localeCompare(a.le))
}

/** Un contrat reconnu dans l'adresse (`?contrat=CDI`). */
export const estContrat = (v: string | null, contrats: readonly TypeContrat[]): v is TypeContrat => !!v && (contrats as readonly string[]).includes(v)
