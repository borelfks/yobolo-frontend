import { nomsDesDomaines } from '@/data/hooks'
import { texteDe } from '@/shared/utils/publications'
import type { DomaineExpertise, Expert, Publication } from '@/shared/types'

/**
 * Le fil de l'accueil connecté, tel que le canevas le montre (planche
 * « Accueil ») : des publications d'experts, filtrées par domaines, sujets,
 * experts et « Enregistrées », triées par date ou par nombre de commentaires.
 */

export type TriDuFil = 'recentes' | 'commentees'

/**
 * La ligne sous le nom d'un expert : son titre professionnel (saisi à son
 * inscription de consultant), sinon ses domaines, puis sa ville.
 */
export const ligneExpert = (e: Pick<Expert, 'titre' | 'domaines' | 'ville'>, domaines: DomaineExpertise[]) => [e.titre || nomsDesDomaines(domaines, e.domaines).join(', '), e.ville].filter(Boolean).join(' · ')

export const TRIS_DU_FIL: TriDuFil[] = ['recentes', 'commentees']

/** Les trois listes de choix du fil (pilules « Domaines », « Sujets », « Experts »). */
export type FiltreDuFil = 'domaines' | 'sujets' | 'experts'

export const FILTRES_DU_FIL: FiltreDuFil[] = ['domaines', 'sujets', 'experts']

/** Nombre d'experts montrés dans la colonne de droite avant « Voir les N experts ». */
export const EXPERTS_EN_APERCU = 3

/** Nombre de sujets du moment (les plus employés). */
export const SUJETS_DU_MOMENT = 6

/** L'identifiant du champ « Ajouter un commentaire… » : « Commenter » y place le curseur. */
export const CHAMP_COMMENTAIRE = 'nouveau-commentaire'

/** Longueur maximale d'un commentaire ou d'une réponse. */
export const LONGUEUR_MAX_COMMENTAIRE = 1000

/** Longueur de l'extrait d'une publication dans le fil, avant « …voir plus ». */
const LONGUEUR_EXTRAIT = 200

/** La première ligne d'une publication : son titre dans les listes (favoris, « Plus de publications de… »). */
export function premiereLigne(publication: Pick<Publication, 'titre' | 'texte'>) {
  return texteDe(publication).split('\n')[0]?.trim() ?? ''
}

/**
 * L'extrait du fil : les deux premières lignes, coupées vers 200 caractères
 * sur un espace. `suite` : le texte est plus long (« …voir plus »).
 */
export function extraitDe(publication: Pick<Publication, 'titre' | 'texte'>) {
  const texte = texteDe(publication)
  const lignes = texte.split('\n').filter((l) => l.trim())
  let extrait = lignes.slice(0, 2).join('\n')
  if (extrait.length > LONGUEUR_EXTRAIT) {
    const coupe = extrait.lastIndexOf(' ', LONGUEUR_EXTRAIT)
    extrait = extrait.slice(0, coupe > 80 ? coupe : LONGUEUR_EXTRAIT)
  }
  return { extrait, suite: texte.replace(/\n+/g, '\n').length > extrait.length + 2 }
}



/** Ajouter ou retirer un identifiant d'une liste de choix. */
export const basculerDans = (liste: string[], id: string) => (liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id])

/** Les initiales d'un nom (« Jean Dupont » → « JD »), quand il n'y a pas de photo. */
export const initiales = (nom: string) =>
  nom
    .split(/\s+/)
    .map((mot) => mot[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()
