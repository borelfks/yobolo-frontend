import { getYear } from 'date-fns'
import { data } from '@/data'
import type { CategorieJustificatif, ProfilPro } from '@/shared/types'

/*
 * L'enregistrement du profil professionnel (table `profilsPro`, un par compte).
 * Un profil validé par YIBOLO qui change de métier, de diplôme / certification
 * ou de CV repart en vérification (canevas : « Un changement … est revérifié »).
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

/** Ce qui manque pour envoyer le profil à YIBOLO (clés de profil.manques). */
export function manquesProfil(p: ProfilPro) {
  return (
    [
      ['metier', !p.metiers.some((m) => m.trim())],
      ['domaine', p.domaines.length === 0],
      ['niveau', !p.niveau],
      ['experience', !p.experience],
      ['cv', !p.cvFichierId],
    ] as const
  )
    .filter(([, manque]) => manque)
    .map(([cle]) => cle)
}

/** Un changement que YIBOLO revérifie sur un profil validé (les pièces du dossier comprises). */
const sensible = (avant: ProfilPro, apres: ProfilPro) =>
  JSON.stringify(avant.metiers) !== JSON.stringify(apres.metiers) ||
  avant.cvFichierId !== apres.cvFichierId ||
  JSON.stringify(avant.diplomes) !== JSON.stringify(apres.diplomes) ||
  JSON.stringify(avant.justificatifs ?? []) !== JSON.stringify(apres.justificatifs ?? [])

/* --- Le dossier du candidat (image du client, 2026-12-28) : Profil, Justificatifs, Vérification --- */

/** Les catégories de pièces, dans l'ordre de l'écran ; seul le diplôme est obligatoire. */
export const CATEGORIES_JUSTIFICATIF: readonly CategorieJustificatif[] = ['diplome', 'certificat', 'experience']

/** Les pièces d'une catégorie. */
export const piecesDe = (p: ProfilPro | undefined, c: CategorieJustificatif) => (p?.justificatifs ?? []).filter((j) => j.categorie === c)

/** Étape 1 remplie : le projet professionnel et la localisation (le nom vient du compte). */
export const profilDossierComplet = (p?: ProfilPro) => !!p && !!p.metiers[0]?.trim() && !!p.filieres?.length && p.domaines.length > 0 && !!p.experience && !!p.pays && !!p.ville

/** Étape 2 remplie : au moins un diplôme ou une formation joint. */
export const diplomeJoint = (p?: ProfilPro) => piecesDe(p, 'diplome').length > 0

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
