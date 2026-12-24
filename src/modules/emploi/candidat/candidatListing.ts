import type { OffreResumee } from '@/data/hooks'
import type { TypeContrat } from '@/shared/types'

/*
 * La liste des offres d'une personne, organisée comme l'image du client
 * (2026-12-24) : les types d'offre en cartes, puis Localisation (Pays ·
 * Région · Ville), Filières, Domaine et Métier, choisis puis appliqués par
 * « Rechercher ».
 */

/** Les offres par page. */
export const PAR_PAGE_OFFRES = 10

/** Les filtres de la recherche (`?lieu=v:Douala&filiere=Gestion&domaine=…&metier=…`). */
export const FILTRES_OFFRES = ['lieu', 'filiere', 'domaine', 'metier'] as const
export type FiltreOffre = (typeof FILTRES_OFFRES)[number]

/** La valeur d'un lieu : un pays (`p:Cameroun`), une région (`r:Littoral`) ou une ville (`v:Douala`). */
export const valeurPays = (pays: string) => `p:${pays}`
export const valeurRegion = (region: string) => `r:${region}`
export const valeurVille = (ville: string) => `v:${ville}`

/** Les valeurs d'une offre pour un filtre (valeurs techniques : le lieu, le nom de la filière, du domaine, le poste). */
export function valeursOffre(o: OffreResumee, f: FiltreOffre): string[] {
  if (f === 'lieu') return [...(o.pays ? [valeurPays(o.pays)] : []), valeurRegion(o.region), valeurVille(o.ville)]
  if (f === 'filiere') return o.filieresNoms
  if (f === 'domaine') return o.domainesNoms
  return [o.titre]
}

/** Les plus récentes d'abord. */
export const trierOffres = (liste: OffreResumee[]) => liste.toSorted((a, b) => b.le.localeCompare(a.le))

/** Un contrat reconnu dans l'adresse (`?contrat=Stage`). */
export const estContrat = (v: string | null, contrats: readonly TypeContrat[]): v is TypeContrat => !!v && (contrats as readonly string[]).includes(v)
