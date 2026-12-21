import { dateDesDonnees } from '@/shared/utils/dates'
import { formaterNumero } from '@/shared/utils/telephone'
import type { Etablissement, ModeCours, PointCle, SemestreProgramme, TypeEcole } from '@/shared/types'
import { MAX_POINTS_CLES } from '@/shared/utils/pointsCles'

/**
 * Écritures de l'espace pro : mise en forme des valeurs enregistrées dans la
 * base de test. Elles restent en français, au même format que les données de
 * la maquette (les données ne se traduisent pas).
 */

/** Réglages de l'espace pro : valeurs simples rangées par clé (`profil.nom`, `compte.email`…). */
export type Valeurs = Record<string, string | boolean>

/** Date du jour au format des données de démo : « 23 nov. 2026 ». */
export const dateDuJour = (d = new Date()) => dateDesDonnees(d)

/** Taille d'un fichier au format des données : « 480 Ko », « 2,4 Mo ». */

/** « Brochure.pdf » → { nom: « Brochure », type: « PDF » } (colonne « type » des documents). */
export function decoupeFichier(fichier: string) {
  const m = /^(.*)\.([a-z0-9]+)$/i.exec(fichier)
  return m ? { nom: m[1] || fichier, type: (m[2] ?? '').toUpperCase() } : { nom: fichier, type: '—' }
}

/** Valeur lue dans les réglages : texte enregistré, sinon la valeur de la maquette. */
export function texte(valeurs: Valeurs, cle: string, defaut: string) {
  const v = valeurs[cle]
  return typeof v === 'string' ? v : defaut
}

/** Interrupteur lu dans les réglages : valeur enregistrée, sinon celle de la maquette. */
export function oui(valeurs: Valeurs, cle: string, defaut: boolean) {
  const v = valeurs[cle]
  return typeof v === 'boolean' ? v : defaut
}

/** Ajoute un préfixe aux clés (`nom` → `profil.nom`). */
export function prefixer(prefixe: string, valeurs: Valeurs): Valeurs {
  return Object.fromEntries(Object.entries(valeurs).map(([k, v]) => [`${prefixe}.${k}`, v]))
}

/** Les valeurs d'un préfixe, sans le préfixe (`profil.nom` → `nom`). */
export function sousCles(prefixe: string, valeurs: Valeurs): Valeurs {
  const debut = `${prefixe}.`
  return Object.fromEntries(Object.entries(valeurs).filter(([k]) => k.startsWith(debut)).map(([k, v]) => [k.slice(debut.length), v]))
}

/* --- Profil de l'établissement -------------------------------------------- */

const TYPES: TypeEcole[] = ['IPES', 'CFP', 'Centre linguistique', 'Auto-école', 'Autre']

/** Les points forts gardés dans le formulaire du profil (texte JSON d'une liste) ; une valeur illisible donne une liste vide. */
export function lireAtouts(texte: string): string[] {
  try {
    const v: unknown = JSON.parse(texte)
    return Array.isArray(v) ? v.filter((a): a is string => typeof a === 'string') : []
  } catch {
    return []
  }
}

/** Les points clés gardés dans le formulaire du profil (texte JSON) ; une valeur illisible donne une liste vide. */
export function lirePointsCles(texte: string): PointCle[] {
  try {
    const v: unknown = JSON.parse(texte)
    return Array.isArray(v) ? v.filter((p): p is PointCle => typeof p === 'object' && p !== null && typeof (p as PointCle).icone === 'string' && typeof (p as PointCle).texte === 'string') : []
  } catch {
    return []
  }
}

/**
 * Champs du formulaire « Profil » qui existent dans la fiche publique
 * (type Etablissement) : publiés, ils changent la fiche. Les autres
 * restent dans les réglages. Les accords d'ouverture ont leur propre table (`accordsEtablissement`).
 */
export function patchEtablissement(valeurs: Valeurs): Partial<Etablissement> {
  const patch: Partial<Etablissement> = {}
  const s = (cle: string) => (typeof valeurs[cle] === 'string' ? (valeurs[cle] as string) : undefined)
  const champs = ['nom', 'sigle', 'description', 'mission', 'region', 'departement', 'arrondissement', 'ville', 'quartier', 'telephone', 'email', 'anneeCreation', 'horaires', 'lieuDit', 'adresse', 'siteWeb', 'niu'] as const
  for (const champ of champs) {
    const v = s(champ)
    if (v !== undefined) patch[champ] = v
  }
  const type = TYPES.find((x) => x === s('type'))
  if (type) patch.type = type
  // Le numéro principal est aussi celui de WhatsApp (case de Profil › Coordonnées).
  if (typeof valeurs.whatsapp === 'boolean') patch.whatsapp = valeurs.whatsapp
  // Les points forts (Profil › Informations générales) : la liste saisie, sans les lignes vides.
  const atouts = s('atouts')
  if (atouts !== undefined) patch.atouts = lireAtouts(atouts).map((a) => a.trim()).filter(Boolean)
  // Les points clés (tuiles de la présentation) : ceux qui ont un texte, trois au plus.
  const points = s('pointsCles')
  if (points !== undefined) patch.pointsCles = lirePointsCles(points).map((p) => ({ icone: p.icone, texte: p.texte.trim() })).filter((p) => p.texte).slice(0, MAX_POINTS_CLES)
  // Les autres numéros (Profil › Coordonnées) : la liste saisie, sans les lignes vides, au format des données.
  const autres = s('autresTelephones')
  if (autres !== undefined) patch.autresTelephones = lireAtouts(autres).filter((n) => n.trim()).map(formaterNumero)
  return patch
}

/* --- Formations ------------------------------------------------------------ */

/** Niveau choisi (clé de la liste) → valeur enregistrée, comme dans les données (« Baccalauréat »). */
export const NIVEAUX = { none: 'Aucun', probatoire: 'Probatoire', bac: 'Baccalauréat', btsHnd: 'BTS / HND', licence: 'Licence' } as const

/** Modes cochés → mode de cours enregistré. « Alternance » seule n'existe pas dans les données : cours du jour. */
export function modeCours(modes: string[]): ModeCours {
  const jour = modes.includes('Jour')
  const soir = modes.includes('Soir')
  return jour && soir ? 'Jour & Soir' : soir ? 'Soir' : 'Jour'
}

/**
 * Le nom d'une formation, composé à partir de ses choix (il n'y a plus d'intitulé à saisir) :
 * « BTS Comptabilité et Gestion des entreprises », « BTS Génie thermique et Énergie – option Froid et Climatisation ».
 */
export function nomFormation(diplome: string, specialite: string, option?: string) {
  return `${diplome} ${specialite}`.trim() + (option ? ` – option ${option}` : '')
}

/** Un semestre du programme tel qu'il est saisi dans « Créer une formation » (matières : une par ligne). */
export type SemestreSaisi = { cle: string; annee: string; semestre: string; heures: string; matieres: string }

/** Une matière par ligne dans le champ « Matières ». */
const SAUT = '\n'

/** Les semestres enregistrés (table `programme`) → les blocs du formulaire. */
export function versSemestresSaisis(lignes: SemestreProgramme[]): SemestreSaisi[] {
  return lignes.map((l) => ({ cle: l.id, annee: l.annee, semestre: l.semestre, heures: l.heures ? String(l.heures) : '', matieres: l.ue.join(SAUT) }))
}

/** Un nouveau semestre : la même année que le précédent ; `nom` : « Semestre 3 » (en français, c'est une donnée). */
export function nouveauSemestre(avant: SemestreSaisi[], nom: string): SemestreSaisi {
  return { cle: `nouveau-${Date.now()}-${avant.length}`, annee: avant.at(-1)?.annee ?? '', semestre: nom, heures: '', matieres: '' }
}

/** Les blocs du formulaire → les lignes à enregistrer (sans les semestres vides ; les matières sans lignes vides). */
export function versLignesProgramme(saisis: SemestreSaisi[], formationId: string): Omit<SemestreProgramme, 'id'>[] {
  return saisis
    .map((s) => ({ formationId, annee: s.annee.trim(), semestre: s.semestre.trim(), heures: Math.max(0, Number.parseInt(s.heures, 10) || 0), ue: s.matieres.split(SAUT).map((m) => m.trim()).filter(Boolean) }))
    .filter((s) => s.semestre || s.ue.length > 0)
}

/** Une liste libre saisie (objectifs, pièces, métiers) : sans les lignes vides. */
export const sansVides = (liste: string[]) => liste.map((x) => x.trim()).filter(Boolean)

/** Code d'une nouvelle formation, sur le modèle de la maquette : « BTS Comptabilité & Gestion » → « BTS-CG ». */
export function codeFormation(intitule: string, diplome: string) {
  const mots = intitule.split(/\s+/).filter((m) => m.length > 2 && m.toLowerCase() !== diplome.toLowerCase())
  const initiales = mots.map((m) => m[0]?.toUpperCase() ?? '').join('').slice(0, 3)
  return `${diplome.slice(0, 3).toUpperCase()}-${initiales || 'F'}`
}

/** Préfixe des identifiants des formations créées dans l'espace pro (`newId` → « formation-… ») ; celles de la maquette commencent par « f- ». */
export const PREFIXE_FORMATION_CREEE = 'formation'

/** Photo d'une formation créée par un testeur : une photo de formation de la maquette. */
export const IMAGE_FORMATION = '/images/maquette/form-bts-compta.jpg'

/* --- Contenus --------------------------------------------------------------- */

/** Catégorie choisie (clé de la liste) → valeur enregistrée, comme dans les données. */
export const CATEGORIES_ACTUALITE = { admission: 'Rentrée / Admission', event: 'Événement', training: 'Formation', results: 'Résultats' } as const

/** Photo d'une actualité créée, selon sa catégorie (photos de la maquette). */
export const IMAGES_ACTUALITE = {
  admission: '/images/maquette/actu-rentree.jpg',
  event: '/images/maquette/actu-ceremonie.jpg',
  training: '/images/maquette/actu-filiere.jpg',
  results: '/images/maquette/actu-ceremonie.jpg',
} as const


/**
 * Le formulaire du profil, partagé par ses onglets : la valeur saisie (pas
 * encore enregistrée), sinon la valeur enregistrée (réglages `profil.*`),
 * sinon celle de la fiche.
 */
export type ProfilForm = {
  texte: (cle: string, defaut: string) => string
  oui: (cle: string, defaut: boolean) => boolean
  changer: (cle: string, v: string | boolean) => void
  /** Valeur enregistrée seulement (aperçu de la page publique). */
  enregistre: (cle: string, defaut: string) => string
  /** Message d'erreur d'un champ, après un essai d'enregistrement. */
  erreur: (cle: string) => string | undefined
}

/** « +237 690 12 34 56 » → « 690 12 34 56 » (le « +237 » est dans sa case). */
export const sansIndicatif = (tel: string) => tel.replace(/^\+?237\s*/, '')
