import { Moon, Repeat, Sun, type LucideIcon } from 'lucide-react'
import { lireDateFrancaise } from '@/shared/utils/dates'
import type { FavoriteKind, Formation, PermisCode, TypeSlug } from '@/shared/types'

/**
 * Logique des listes de l'univers École (page École, listes IPES / CFP /
 * Autres, auto-écoles) : la forme commune d'une école résumée, les filtres,
 * les tris et la lecture des filtres dans l'adresse. Tout se calcule à partir
 * des données (aucun chiffre écrit ici).
 */

/** Le genre d'une école : un type d'établissement, ou une auto-école. */
export type GenreEcole = TypeSlug | 'auto'

/** Une école résumée pour les vignettes et les filtres (établissement ou auto-école). */
export type EcoleResumee = {
  id: string
  genre: GenreEcole
  nom: string
  sigle: string
  image: string
  logo?: string
  ville: string
  quartier: string
  region: string
  /** Établissement vérifié : ses accords (création, ouverture) sont enregistrés. */
  verifie: boolean
  note: number
  nbAvis: number
  filieres: string[]
  /** Les formations publiées (vide pour une auto-école). */
  formations: Formation[]
  rentree: string
  /** Année de création (auto-écoles). */
  creation?: number
  /** Les permis proposés, dans l'ordre A → E (auto-écoles). */
  permis: PermisCode[]
  /** L'adresse de sa fiche. */
  href: string
  /** Le genre de favori qu'elle devient. */
  favori: FavoriteKind
}

/** Résultats par page dans les listes (canevas : « 1 – 10 sur N »). */
export const PAR_PAGE = 10

/** Les filières d'une vignette : toutes jusqu'à 4, sinon les 3 premières et « +N ». */
export function resumeFilieres(filieres: string[]) {
  return filieres.length > 4 ? [...filieres.slice(0, 3), `+${filieres.length - 3}`] : filieres
}

/** Ordre « Pertinence » : vérifiés d'abord, puis le plus d'avis, puis le plus de formations. */
export function parPertinence(a: EcoleResumee, b: EcoleResumee) {
  return Number(b.verifie) - Number(a.verifie) || b.nbAvis - a.nbAvis || b.formations.length - a.formations.length
}

/* --- Page École : toutes les écoles ----------------------------------------- */

/** Les types de la page École, dans l'ordre des tuiles et du carrousel (maquette, page 4). */
export const GENRES_ECOLE: GenreEcole[] = ['ipes', 'cfp', 'centres-linguistiques', 'auto', 'autres']

/** Le nombre d'écoles de chaque type mises en tête, dans le carrousel. */
export const A_LA_UNE_PAR_TYPE = 3

/** Écoles par page sous le carrousel (une grille de 4 colonnes). */
export const PAR_PAGE_ECOLE = 12

/**
 * Le carrousel de la page École : les meilleures écoles de chaque type
 * (pertinence), en alternant les types (IPES, CFP, centre linguistique,
 * auto-école, autre, puis la deuxième de chacun…), en nombre multiple de 4 :
 * le carrousel avance par 4 cartes, la dernière page est pleine.
 */
export function aLaUne(ecoles: EcoleResumee[]) {
  const parType = GENRES_ECOLE.map((g) => ecoles.filter((e) => e.genre === g).sort(parPertinence).slice(0, A_LA_UNE_PAR_TYPE))
  const toutes = Array.from({ length: A_LA_UNE_PAR_TYPE }, (_, i) => parType.flatMap((l) => (l[i] ? [l[i]] : []))).flat()
  return toutes.length >= 4 ? toutes.slice(0, toutes.length - (toutes.length % 4)) : toutes
}

export const TRIS_ECOLES = ['pertinence', 'notes', 'nom'] as const
export type TriEcoles = (typeof TRIS_ECOLES)[number]

export function trierEcoles(liste: EcoleResumee[], tri: TriEcoles) {
  const copie = [...liste]
  if (tri === 'notes') return copie.sort((a, b) => b.note - a.note || b.nbAvis - a.nbAvis)
  if (tri === 'nom') return copie.sort((a, b) => a.nom.localeCompare(b.nom))
  return copie.sort(parPertinence)
}

/**
 * « Localisation » de la page École : une région, une ville ou un quartier,
 * gardé dans l'adresse avec sa nature (`r:Centre`, `v:Yaoundé`, `q:Yaoundé/Bastos`).
 */
export type Lieu = { nature: 'r' | 'v' | 'q'; region: string; ville: string; quartier: string }

export function lireLieu(valeur: string): Lieu | null {
  const i = valeur.indexOf(':')
  const nature = valeur.slice(0, i)
  const reste = i < 0 ? '' : valeur.slice(i + 1)
  if (!reste) return null
  if (nature === 'r') return { nature, region: reste, ville: '', quartier: '' }
  if (nature === 'v') return { nature, region: '', ville: reste, quartier: '' }
  if (nature === 'q') {
    const j = reste.indexOf('/')
    const ville = reste.slice(0, j)
    const quartier = j < 0 ? '' : reste.slice(j + 1)
    return ville && quartier ? { nature, region: '', ville, quartier } : null
  }
  return null
}

export function ecrireLieu(l: Lieu) {
  return l.nature === 'r' ? `r:${l.region}` : l.nature === 'v' ? `v:${l.ville}` : `q:${l.ville}/${l.quartier}`
}

export function dansLeLieu(e: EcoleResumee, l: Lieu) {
  return l.nature === 'r' ? e.region === l.region : l.nature === 'v' ? e.ville === l.ville : e.ville === l.ville && e.quartier === l.quartier
}

/** Les lieux proposés par « Localisation », par nature. */
export type LieuxEcoles = ReturnType<typeof lieuxDesEcoles>

/** Les lieux proposés : régions, villes et quartiers des écoles, avec leur nombre d'écoles, dans l'ordre alphabétique. */
export function lieuxDesEcoles(ecoles: EcoleResumee[]) {
  const compter = (cles: string[]) => {
    const n = new Map<string, number>()
    cles.filter((c) => !c.endsWith(':') && !c.endsWith('/')).forEach((c) => n.set(c, (n.get(c) ?? 0) + 1))
    return [...n.entries()].map(([valeur, nombre]) => ({ lieu: lireLieu(valeur)!, valeur, nombre })).filter((x) => x.lieu).sort((a, b) => a.valeur.localeCompare(b.valeur))
  }
  return {
    regions: compter(ecoles.map((e) => `r:${e.region ?? ''}`)),
    villes: compter(ecoles.map((e) => `v:${e.ville ?? ''}`)),
    quartiers: compter(ecoles.map((e) => (e.quartier ? `q:${e.ville}/${e.quartier}` : 'q:'))),
  }
}

/* --- Listes IPES, CFP, Autres ---------------------------------------------- */

/** Les modes de cours d'une formation, tels qu'ils sont dans les données, et leur apparence (maquette, image « IPES – Cours (Jour/Soir) ») : soleil, lune, flèches. */
export const MODES_COURS = {
  Jour: { cle: 'jour', icone: Sun, couleur: 'text-warning-strong', badge: 'amber' },
  Soir: { cle: 'soir', icone: Moon, couleur: 'text-tone-violet', badge: 'violet' },
  'Jour & Soir': { cle: 'jourSoir', icone: Repeat, couleur: 'text-success', badge: 'green' },
} as const satisfies Record<string, { cle: string; icone: LucideIcon; couleur: string; badge: 'amber' | 'violet' | 'green' }>
export type ModeCours = keyof typeof MODES_COURS
/** L'apparence du mode d'une formation (un mode inconnu : celui du jour). */
export const modeCours = (mode: string) => MODES_COURS[(mode in MODES_COURS ? mode : 'Jour') as ModeCours]

/** Les pages d'un type d'école, à côté de sa liste (maquette, pages 18 à 20 ; pas de « Frais », refusés). */
export const VUES_TYPE = ['filieres', 'diplomes', 'regions', 'villes', 'cours'] as const
export type VueType = (typeof VUES_TYPE)[number]

export const TRIS_ETABLISSEMENTS = ['pertinence', 'notes', 'formations', 'nom'] as const
export type TriEtablissements = (typeof TRIS_ETABLISSEMENTS)[number]

export function trierEtablissements(liste: EcoleResumee[], tri: TriEtablissements) {
  const copie = [...liste]
  if (tri === 'notes') return copie.sort((a, b) => b.note - a.note || b.nbAvis - a.nbAvis)
  if (tri === 'formations') return copie.sort((a, b) => b.formations.length - a.formations.length)
  if (tri === 'nom') return copie.sort((a, b) => a.nom.localeCompare(b.nom))
  return copie.sort(parPertinence)
}

/** Les filtres des établissements, dans l'ordre de la maquette (pages 18 à 20) ; pas de frais (refusés). */
export const FILTRES_ETABLISSEMENTS = ['region', 'ville', 'filiere', 'diplome', 'cours'] as const
export type FiltreEtablissement = (typeof FILTRES_ETABLISSEMENTS)[number]
/** Les valeurs du filtre « Cours » (libellés traduits à l'affichage). */
export type ValeurCours = 'jour' | 'soir'

/** Les valeurs d'un établissement pour un filtre. */
export function valeursEtablissement(e: EcoleResumee, filtre: FiltreEtablissement): string[] {
  if (filtre === 'region') return e.region ? [e.region] : []
  if (filtre === 'ville') return [e.ville]
  if (filtre === 'diplome') return e.formations.map((f) => f.diplome)
  // Les filières de ses formations publiées (la langue d'un cours, pour un centre linguistique).
  if (filtre === 'filiere') return e.formations.flatMap((f) => (f.filiere ? [f.filiere] : []))
  const cours: ValeurCours[] = []
  if (e.formations.some((f) => f.mode.includes('Jour'))) cours.push('jour')
  if (e.formations.some((f) => f.mode.includes('Soir'))) cours.push('soir')
  return cours
}

/* --- Auto-écoles -------------------------------------------------------- */

export const TRIS_AUTO_ECOLES = ['pertinence', 'notes', 'nom', 'anciennes'] as const
export type TriAutoEcoles = (typeof TRIS_AUTO_ECOLES)[number]

export function trierAutoEcoles(liste: EcoleResumee[], tri: TriAutoEcoles) {
  const copie = [...liste]
  if (tri === 'nom') return copie.sort((a, b) => a.nom.localeCompare(b.nom))
  if (tri === 'anciennes') return copie.sort((a, b) => (a.creation ?? 0) - (b.creation ?? 0))
  return copie.sort((a, b) => b.note - a.note || b.nbAvis - a.nbAvis || b.permis.length - a.permis.length)
}

/** Les filtres de la liste des auto-écoles, dans l'ordre de la maquette (page 34). */
export const FILTRES_AUTO_ECOLES = ['permis', 'region', 'ville', 'quartier'] as const
export type FiltreAutoEcole = (typeof FILTRES_AUTO_ECOLES)[number]

export function valeursAutoEcole(a: EcoleResumee, filtre: FiltreAutoEcole): string[] {
  return filtre === 'permis' ? a.permis : filtre === 'region' ? (a.region ? [a.region] : []) : filtre === 'quartier' ? (a.quartier ? [a.quartier] : []) : [a.ville]
}

/* --- Filtres communs ------------------------------------------------------- */

/** Les valeurs cochées de chaque filtre, lues dans l'adresse (`?ville=Douala&ville=Kribi`). */
export function lireSelection<F extends string>(params: URLSearchParams, filtres: readonly F[]) {
  return Object.fromEntries(filtres.map((f) => [f, params.getAll(f)])) as Record<F, string[]>
}

/** Passe les filtres cochés, sauf `sauf` (pour compter les options d'un filtre ouvert). */
export function passeFiltres<F extends string>(valeurs: (filtre: F) => string[], selection: Record<F, string[]>, filtres: readonly F[], sauf?: F) {
  return filtres.every((f) => f === sauf || selection[f].length === 0 || selection[f].some((v) => valeurs(f).includes(v)))
}

/** Les options d'un filtre : toutes ses valeurs, avec le nombre d'éléments (écoles, offres) qui passent les autres filtres. */
export function optionsDuFiltre<T, F extends string>(liste: T[], filtre: F, valeurs: (e: T, f: F) => string[], passe: (e: T) => boolean) {
  const nombres = new Map<string, number>()
  for (const e of liste.filter(passe)) for (const v of new Set(valeurs(e, filtre))) nombres.set(v, (nombres.get(v) ?? 0) + 1)
  const toutes = [...new Set(liste.flatMap((e) => valeurs(e, filtre)))]
  return toutes.map((valeur) => ({ valeur, nombre: nombres.get(valeur) ?? 0 }))
}

/** Ajoute ou retire une valeur cochée. */
export const basculer = (liste: string[], valeur: string) => (liste.includes(valeur) ? liste.filter((v) => v !== valeur) : [...liste, valeur])

/** Une valeur reconnue dans une liste fermée, sinon la première. */
export function parmi<T extends string>(valeur: string | null, liste: readonly T[]): T {
  return (liste as readonly string[]).includes(valeur ?? '') ? (valeur as T) : liste[0]!
}

/**
 * Les principales filières d'un établissement : les filières que l'école a
 * choisies en créant ses formations publiées (nomenclature), de la plus
 * fournie à la moins fournie, `max` au plus. Calculées, jamais saisies.
 */
export function principalesFilieres(formations: Formation[], max = 5): string[] {
  const compte = new Map<string, number>()
  for (const f of formations) {
    const nom = f.filiere ?? f.domaine
    if (nom) compte.set(nom, (compte.get(nom) ?? 0) + 1)
  }
  return [...compte.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, max).map(([nom]) => nom)
}

/** La prochaine rentrée des formations d'une école (à partir d'aujourd'hui) ; `undefined` s'il n'y en a pas. */
export function prochaineRentree(formations: Formation[], aujourdhui: Date): Date | undefined {
  return formations
    .map((f) => (f.rentree ? lireDateFrancaise(f.rentree) : undefined))
    .filter((d): d is Date => !!d && d >= aujourdhui)
    .sort((x, y) => x.getTime() - y.getTime())[0]
}
