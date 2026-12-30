import { getYear } from 'date-fns'
import { data, newId } from '@/data'
import { joindreFichier } from '@/shared/utils/fichiers'
import type { CategorieJustificatif, Compte, JustificatifPro, ProfilPro } from '@/shared/types'

/*
 * L'enregistrement du profil professionnel (table `profilsPro`, un par compte).
 * Un profil validé par YIBOLO ne repart en vérification que pour un **nouveau
 * document** (justificatif ou CV) ; le reste se modifie librement (demande du 2026-12-30).
 */

/** Un profil neuf : rien n'est rempli ; il est visible des entreprises une fois validé (Paramètres › Emploi). */
export const profilVide = (compteId: string): ProfilPro => ({
  id: compteId,
  compteId,
  metiers: [],
  domaines: [],
  specialites: [],
  disponibilite: 'immediate',
  contrats: [],
  villes: [],
  modes: [],
  permis: [],
  apropos: '',
  diplomes: [],
  experiences: [],
  competences: [],
  outils: [],
  langues: [],
  visibilite: { profil: true, salaire: false, ageNationalite: false, whatsapp: true },
})

/**
 * Ce que YIBOLO revérifie sur un profil validé : **seulement les documents** (demande du 2026-12-30 : « pas tous et
 * n'importe quoi ») : un justificatif nouveau ou remplacé, un nouveau CV. Un document retiré, un métier, une formation,
 * une langue… ne le renvoient pas en vérification.
 */
const sensible = (avant: ProfilPro, apres: ProfilPro) => {
  const connus = new Set((avant.justificatifs ?? []).map((j) => j.fichierId))
  return (apres.justificatifs ?? []).some((j) => !connus.has(j.fichierId)) || (!!apres.cvFichierId && apres.cvFichierId !== avant.cvFichierId)
}

/* --- Le dossier du candidat (image du client, 2026-12-28) : Profil, Justificatifs, Vérification --- */

/**
 * Les catégories de pièces, dans l'ordre de « Justificatifs et vérification du
 * profil » (document du client, 2026-12-28) : la pièce d'identité et le
 * diplôme sont obligatoires ; la preuve d'expérience et les certifications, non.
 */
export const CATEGORIES_JUSTIFICATIF: readonly CategorieJustificatif[] = ['identite', 'diplome', 'experience', 'certificat']
/** Le dossier est en cours de vérification par YIBOLO : rien ne se modifie ni ne s'ajoute (profil, parcours, documents) avant la décision (demande du 2026-12-28). */
export const enVerification = (p?: ProfilPro) => p?.statut === 'En attente'

/** Les fichiers acceptés pour une pièce : PDF, JPG, PNG. */
export const ACCEPTE = '.pdf,.jpg,.jpeg,.png'
export const TYPES_ACCEPTES = ['application/pdf', 'image/jpeg', 'image/png']
const OBLIGATOIRES: readonly CategorieJustificatif[] = ['identite', 'diplome']
export const estObligatoire = (c: CategorieJustificatif) => OBLIGATOIRES.includes(c)

/** Les pièces d'une catégorie. */
export const piecesDe = (p: ProfilPro | undefined, c: CategorieJustificatif) => (p?.justificatifs ?? []).filter((j) => j.categorie === c)

/** Étape 1 remplie (et « Modifier mon profil ») : le projet professionnel (dont les types d’opportunités et la présentation) et la localisation (le nom vient du compte). */
export const profilDossierComplet = (p?: ProfilPro) => !!p && !!p.metiers[0]?.trim() && !!p.filieres?.length && p.domaines.length > 0 && p.contrats.length > 0 && !!p.pays && !!p.ville

/**
 * Le parcours est justifié : au moins une formation (diplôme ou certification) avec son document, joint dans sa
 * fenêtre (2026-12-30) ; un ancien diplôme rattaché à rien compte aussi.
 */
export const parcoursJustifie = (p?: ProfilPro) =>
  !!p && ((p.diplomes ?? []).some((d) => piecesDuParcours(p.justificatifs, d.id, categorieFormation(d)).length > 0) || piecesDe(p, 'diplome').some((j) => !j.pour))

/** La catégorie du document d'une formation : un diplôme ou une certification. */
export const categorieFormation = (d: { type?: string }): CategorieJustificatif => (d.type === 'certification' ? 'certificat' : 'diplome')

/** Étape 2 remplie : la pièce d'identité et le parcours justifié (une formation et son document). */
export const piecesObligatoiresJointes = (p?: ProfilPro) => piecesDe(p, 'identite').length > 0 && parcoursJustifie(p)

/**
 * L'état d'une catégorie de pièces, comme sur l'écran du client : à fournir
 * (obligatoire, absente), optionnelle, prête à envoyer (pas encore envoyée à
 * YIBOLO), en cours de vérification, vérifiée, ou action requise (dossier non validé).
 */
export type EtatPieces = 'aFournir' | 'optionnel' | 'aEnvoyer' | 'enVerification' | 'verifiee' | 'actionRequise'
export function etatPieces(c: CategorieJustificatif, pieces: { fichierId?: string; verifie?: boolean }[], statut?: ProfilPro['statut']): EtatPieces {
  if (!pieces.length) return estObligatoire(c) ? 'aFournir' : 'optionnel'
  if (!statut || pieces.some((x) => !x.fichierId)) return 'aEnvoyer'
  // Tous vérifiés par YIBOLO : la pièce reste vérifiée, même si le dossier repart en vérification pour une autre.
  if (pieces.every((x) => x.verifie)) return 'verifiee'
  if (statut === 'En attente') return 'enVerification'
  return statut === 'Validé' ? 'verifiee' : 'actionRequise'
}

/** « Profil complété à 85 % » : la part des informations utiles remplies (la photo, le projet, le parcours, les pièces obligatoires). */
export function completionProfil(compte: Compte, p?: ProfilPro) {
  const points = [
    !!(p?.photo || compte.avatar),
    !!(p?.pays && p.ville),
    !!p?.metiers.length,
    !!p?.filieres?.length,
    !!p?.domaines.length,
    !!p?.contrats.length,
    !!p?.langues.length,
    !!p?.diplomes.length,
    !!p?.competences.length,
    !!p?.apropos.trim(),
    piecesDe(p, 'identite').length > 0,
    piecesDe(p, 'diplome').length > 0,
  ]
  return Math.round((points.filter(Boolean).length * 100) / points.length)
}

/** La référence d'un nouveau dossier : « YB-PRO-2026-00158 », à la suite des références déjà données. */
export function nouvelleReference(profils: ProfilPro[], maintenant = new Date()) {
  const dernier = Math.max(0, ...profils.map((p) => Number(p.reference?.split('-').at(-1)) || 0))
  return `YB-PRO-${getYear(maintenant)}-${String(dernier + 1).padStart(5, '0')}`
}

/**
 * Enregistre le profil d'un compte. `envoyer` : il part à YIBOLO (« En attente »).
 * Renvoie `revalide` quand un profil validé repart en vérification.
 */
export async function enregistrerProfil(compteId: string, avant: ProfilPro | undefined, changements: Partial<ProfilPro>, { envoyer = false } = {}) {
  const depart = avant ?? profilVide(compteId)
  const apres: ProfilPro = { ...depart, ...changements }
  const revalide = !envoyer && depart.statut === 'Validé' && sensible(depart, apres)
  if (envoyer || revalide) Object.assign(apres, { statut: 'En attente', le: new Date().toISOString(), motifRefus: undefined })
  await data.put('profilsPro', apres)
  return { profil: apres, revalide }
}

/** Le nombre de documents qu'on joint au plus à une formation, une expérience ou un projet (2026-12-30). */
export const PIECES_PAR_ELEMENT = 5

/**
 * Les documents joints à une formation, une expérience ou un projet
 * (plusieurs possibles, 2026-12-30) : ceux qui lui sont rattachés (`pour`) ;
 * pour la formation d'un ancien dossier (`categorie`), à défaut, une pièce de
 * sa catégorie rattachée à rien.
 */
export function piecesDuParcours(liste: JustificatifPro[] | undefined, id: string, categorie?: CategorieJustificatif) {
  const siennes = (liste ?? []).filter((j) => j.pour === id)
  if (siennes.length || !categorie) return siennes
  const ancienne = (liste ?? []).find((j) => j.categorie === categorie && !j.pour)
  return ancienne ? [ancienne] : []
}

/** Les fichiers choisis dans une fenêtre du parcours, enregistrés (table `fichiers`) et rattachés à leur élément. */
export async function joindrePieces(fichiers: File[], categorie: CategorieJustificatif, pour: string): Promise<JustificatifPro[]> {
  const pieces: JustificatifPro[] = []
  for (const f of fichiers) {
    const joint = await joindreFichier(f)
    pieces.push({ id: newId('just'), categorie, fichierId: joint.id, nom: f.name, taille: f.size, pour })
  }
  return pieces
}

/** La liste des pièces sans celles, pas encore vérifiées, d'une formation, d'une expérience ou d'un projet retiré. */
export const sansJustificatifDe = (liste: JustificatifPro[] | undefined, id: string) => (liste ?? []).filter((x) => !(x.pour === id && !x.verifie))
