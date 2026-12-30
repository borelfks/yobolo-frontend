import type { PageMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'

/**
 * Les rubriques de « Mon compte » grisées et non cliquables pour le moment
 * (demande du 2026-12-30) : « Mes formations », « Mes compétences », « Mon
 * bureau privé ». Leurs pages restent ; les boutons qui y mènent sont grisés
 * aussi. Retirer une rubrique de la liste la rouvre.
 */
export const PAGES_GRISEES: readonly PageMonCompte[] = ['formations', 'competences', 'bureau']

/** La rubrique est-elle grisée ? */
export const estGrisee = (page: PageMonCompte) => PAGES_GRISEES.includes(page)
