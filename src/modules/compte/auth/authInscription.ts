import type { Role, TypeEcole } from '@/shared/types'
import type { GenreEspace } from '@/modules/compte/auth/espaces'
import type { Autorite } from '@/shared/utils/accords'

/**
 * L'inscription d'une personne (tout le monde commence ainsi, décision du
 * 2026-12-14), puis la création d'un espace (école, entreprise, consultant)
 * depuis son compte : étapes, types d'établissement et ce qui en dépend.
 */

/** Les étapes de l'inscription d'une personne. */
export type Etape = 'vous' | 'acces' | 'code'
export const ETAPES: Etape[] = ['vous', 'acces', 'code']

/** Les étapes de la création d'un espace ; un consultant a une étape « Activité » après ses informations. Pas de code : la personne a déjà confirmé son numéro. */
export type EtapeEspace = 'genre' | 'infos' | 'activite' | 'verification'
export const ETAPES_ESPACE: Record<GenreEspace, EtapeEspace[]> = {
  consultant: ['genre', 'infos', 'activite', 'verification'],
  ecole: ['genre', 'infos', 'verification'],
  entreprise: ['genre', 'infos', 'verification'],
}

/** Les types d'établissement de l'étape « Infos ». */
export const TYPES_ETABLISSEMENT = ['ipes', 'cfp', 'linguistique', 'auto', 'autres'] as const
export type TypeEtablissement = (typeof TYPES_ETABLISSEMENT)[number]

/** Pour chaque type : son type d'école, le rôle du compte, l'autorité proposée et l'exemple de numéro d'accord. */
export const PAR_TYPE: Record<TypeEtablissement, { type: TypeEcole; role: Exclude<Role, 'utilisateur'>; autorite: Autorite; exemple: 'minesup' | 'minefop' | 'mint' }> = {
  ipes: { type: 'IPES', role: 'ipes', autorite: 'MINESUP', exemple: 'minesup' },
  cfp: { type: 'CFP', role: 'cfp', autorite: 'MINEFOP', exemple: 'minefop' },
  // Un centre linguistique (cours de langue) : agréé par le MINEFOP comme les centres de formation.
  linguistique: { type: 'Centre linguistique', role: 'autre', autorite: 'MINEFOP', exemple: 'minefop' },
  autres: { type: 'Autre', role: 'autre', autorite: 'MINEFOP', exemple: 'minefop' },
  // Le rôle des écoles « Autres » ; l'espace pro s'adapte au type de l'établissement (Auto-école : permis et planning).
  auto: { type: 'Auto-école', role: 'autre', autorite: 'MINT', exemple: 'mint' },
}

/** Les fonctions du responsable (libellés : auth, inscription.fonctions.<clé>). */
export const FONCTIONS = ['directeur', 'promoteur', 'fondateur', 'directeurEtudes', 'responsableAdministratif', 'gerant', 'secretaire', 'autre'] as const
