import type { TypeEcole, TypeSlug } from '@/shared/types'

/**
 * Configuration des types d'école : ce n'est pas une donnée (elle ne change
 * pas d'un établissement à l'autre), c'est la correspondance entre les
 * adresses (`/ecoles/ipes|cfp|centres-linguistiques|autres`) et les types, et la couleur des badges.
 * Les chiffres de chaque type sont dans la base (table `typesEcole`).
 */

/** Couleur du badge de chaque type. */
export const typeTone: Record<TypeEcole, 'blue' | 'violet' | 'orange' | 'green' | 'amber'> = {
  IPES: 'blue',
  CFP: 'violet',
  'Centre linguistique': 'amber',
  'Auto-école': 'orange',
  Autre: 'green',
}

/** Le type d'école d'une adresse. */
export const typeOfSlug: Record<TypeSlug, TypeEcole> = { ipes: 'IPES', cfp: 'CFP', 'centres-linguistiques': 'Centre linguistique', autres: 'Autre' }

/** L'adresse d'un type d'école. */
export const slugOfType = (t: TypeEcole): TypeSlug | 'auto-ecoles' =>
  t === 'IPES' ? 'ipes' : t === 'CFP' ? 'cfp' : t === 'Centre linguistique' ? 'centres-linguistiques' : t === 'Autre' ? 'autres' : 'auto-ecoles'

export const isTypeSlug = (s?: string): s is TypeSlug => s === 'ipes' || s === 'cfp' || s === 'centres-linguistiques' || s === 'autres'

/** Un centre linguistique : ses formations sont des cours de langue (langue, niveaux CECRL, examens préparés…), demande du 2026-12-05. */
export const estCentreLinguistique = (t?: TypeEcole) => t === 'Centre linguistique'
