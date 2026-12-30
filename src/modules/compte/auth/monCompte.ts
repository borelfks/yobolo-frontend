import { ROUTES } from '@/shared/utils/routes'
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

/** Un lien qui mène à une rubrique grisée (« Mes formations » et son reçu, « Mes compétences », « Mon bureau privé ») : il se grise aussi. */
export function lienGrise(to: string) {
  const chemin = to.split(/[?#]/)[0]
  return (
    (estGrisee('formations') && (chemin === ROUTES.mesFormations || chemin.startsWith(`${ROUTES.mesFormations}/`))) ||
    (estGrisee('competences') && chemin === ROUTES.mesCompetences) ||
    (estGrisee('bureau') && chemin === ROUTES.bureauPrive)
  )
}
