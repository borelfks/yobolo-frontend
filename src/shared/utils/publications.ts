import type { Compte, MediaPublication, Publication } from '@/shared/types'
import { texteBrut } from '@/shared/utils/texteEnrichi'

/*
 * Les médias d'une publication, lus par l'accueil et par « Mes favoris »
 * (un seul code).
 */

/** Les médias d'une publication : ceux joints par l'auteur, ou la photo d'une publication de départ. */
export const mediasDe = (p: Publication): MediaPublication[] => p.medias ?? (p.image ? [{ type: 'image', src: p.image, nom: '' }] : [])

/** La première image (ou l'affiche de la vidéo) : la vignette d'une publication. */
export const vignetteDe = (p: Publication) => {
  const m = mediasDe(p).find((x) => x.type === 'image' || x.type === 'video')
  return m?.type === 'video' ? m.affiche : m?.src
}

/** « Création d’entreprise » → « CreationEntreprise » : le mot-dièse d'un sujet (sans le #). */
export function motDiese(nom: string) {
  return nom
    .replace(/(^|\s)[dlDL][’']/g, ' ')
    .replace(/[’']/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((mot) => mot[0]!.toUpperCase() + mot.slice(1))
    .join('')
}

/** Le titre d'une publication : le sien, sinon la première ligne de son texte (sans ses marques). */
export const titreDe = (p: Pick<Publication, 'titre' | 'texte'>) => p.titre?.trim() || texteBrut(p.texte).trim().split('\n')[0] || ''

/** Les vues d'une publication : le chiffre de départ plus une par compte qui l'a ouverte (table `lectures`). */
export const nombreDeVues = (p: Publication, lectures: { publicationId: string }[]) => p.lectures + lectures.filter((l) => l.publicationId === p.id).length

/** Le texte entier d'une publication : son titre (s'il y en a un) en première ligne. */
export function texteDe(publication: Pick<Publication, 'titre' | 'texte'>) {
  const texte = texteBrut(publication.texte).trim()
  return publication.titre?.trim() ? `${publication.titre.trim()}
${texte}` : texte
}

/** Sans accents ni majuscules, pour chercher « fiscalite » comme « Fiscalité ». */
const simplifier = (texte: string) => texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase()

/** La recherche du fil : dans le texte de la publication et le nom de son auteur. */
export function contient(publication: Pick<Publication, 'titre' | 'texte'>, recherche: string, nomAuteur = '') {
  if (!recherche) return true
  return simplifier(`${texteDe(publication)} ${nomAuteur}`).includes(simplifier(recherche))
}

/**
 * Le compte de la personne qui a écrit une publication : celle qui possède
 * l'espace consultant (ses publications sont dans son « Mes publications »).
 */
export function compteAuteur(p: Pick<Publication, 'auteurType' | 'auteurId'>, comptes: Compte[]) {
  if (p.auteurType === 'compte') return p.auteurId
  const espace = comptes.find((c) => c.consultantId === p.auteurId)
  return espace?.proprietaireId ?? espace?.id
}
