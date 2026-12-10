import { createRoute, type RouteComponent } from '@tanstack/react-router'
import { ConsultantLayout } from '@/app/layouts/ConsultantLayout'
import { ROUTE_PATTERNS as P } from '@/shared/utils/routes'
import { AjouterExpertise, DisponibilitesConsultant, EditionService, ProfilConsultant, ServicesConsultant, TableauConsultant } from './pages'
import { racine } from './racine'

/** L'espace du consultant (univers Consultation) : son menu, la barre du haut, réservé à un compte consultant (ConsultantLayout). */
const cadre = createRoute({ getParentRoute: () => racine, path: P.espaceConsultant.root, component: ConsultantLayout })

const page = (path: string, Page: RouteComponent) => createRoute({ getParentRoute: () => cadre, path, component: Page })

export const routesConsultant = cadre.addChildren([
  page('/', TableauConsultant),
  page(P.espaceConsultant.nouvelleExpertise, AjouterExpertise),
  page(P.espaceConsultant.profil, ProfilConsultant),
  page(P.espaceConsultant.services, ServicesConsultant),
  page(P.espaceConsultant.nouveauService, EditionService),
  page(P.espaceConsultant.modifierService, EditionService),
  page(P.espaceConsultant.disponibilites, DisponibilitesConsultant),
])
