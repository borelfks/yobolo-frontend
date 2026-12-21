import { Briefcase, Building2, FlaskConical, Globe, GraduationCap, HeartHandshake, Languages, Laptop, LibraryBig, Trophy, Users, Wrench, type LucideIcon } from 'lucide-react'

/**
 * Les icônes proposées pour les « points clés » d'une école (tuiles de la
 * présentation, onglet Informations, maquette du 2026-12-21) : l'école choisit
 * l'icône de chacun dans Profil › Informations générales ; la clé est enregistrée.
 */
export const ICONES_POINTS_CLES = {
  qualite: Trophy,
  enseignants: Users,
  emploi: Briefcase,
  diplome: GraduationCap,
  pratique: Wrench,
  numerique: Laptop,
  international: Globe,
  accompagnement: HeartHandshake,
  bibliotheque: LibraryBig,
  laboratoire: FlaskConical,
  langues: Languages,
  equipements: Building2,
} as const satisfies Record<string, LucideIcon>

export type CleIconePointCle = keyof typeof ICONES_POINTS_CLES

/** Les clés, dans l'ordre de la liste. */
export const CLES_ICONES_POINTS_CLES = Object.keys(ICONES_POINTS_CLES) as CleIconePointCle[]

/** Trois points clés au plus (les trois tuiles de la maquette). */
export const MAX_POINTS_CLES = 3

/** L'icône d'une clé enregistrée ; une clé inconnue donne le trophée. */
export const iconePointCle = (cle: string): LucideIcon => (cle in ICONES_POINTS_CLES ? ICONES_POINTS_CLES[cle as CleIconePointCle] : Trophy)
