/*
 * Les images par défaut (décision du 2026-12-14) : une personne sans photo a
 * une silhouette selon sa civilité ; une école ou une entreprise sans logo,
 * son pictogramme. Fichiers et sources : public/images/defaut/README.md.
 */

/** Ce que représente l'image : une personne (selon sa civilité), une école, une entreprise. */
export type GenreImage = 'homme' | 'femme' | 'personne' | 'ecole' | 'entreprise'

/** « Monsieur » : homme ; « Madame », « Mademoiselle » : femme ; inconnue : silhouette neutre. */
export const genreDeCivilite = (civilite?: string): 'homme' | 'femme' | 'personne' =>
  civilite === 'Monsieur' ? 'homme' : civilite === 'Madame' || civilite === 'Mademoiselle' ? 'femme' : 'personne'

/** L'adresse de l'image par défaut. */
export const imageParDefaut = (genre: GenreImage) => `/images/defaut/${genre}.svg`

/** La photo d'une personne, sinon sa silhouette selon sa civilité. */
export const photoDePersonne = (photo: string | undefined, civilite?: string) => photo || imageParDefaut(genreDeCivilite(civilite))

/** Une image qui ne se charge pas (adresse morte, hors connexion) : on montre l'image par défaut, une seule fois. */
export const replierSur = (defaut: string) => (e: { currentTarget: HTMLImageElement }) => {
  if (!e.currentTarget.src.endsWith(defaut)) e.currentTarget.src = defaut
}
