import { createRoute, type RouteComponent } from '@tanstack/react-router'
import { EntrepriseLayout } from '@/app/layouts/EntrepriseLayout'
import { ROUTE_PATTERNS as P } from '@/shared/utils/routes'
import { CandidaturesEntreprise, EditionOffre, OffresEntreprise, ProfilEntreprise, TableauEntreprise } from './pages'
import { racine } from './racine'

/** L'espace entreprise (univers Emploi) : menu de l'entreprise, barre du haut, garde d'accès (EntrepriseLayout). */
const cadre = createRoute({ getParentRoute: () => racine, path: P.entreprise.root, component: EntrepriseLayout })

const page = (path: string, Page: RouteComponent) => createRoute({ getParentRoute: () => cadre, path, component: Page })

export const routesEntreprise = cadre.addChildren([
  page('/', TableauEntreprise),
  page(P.entreprise.profil, ProfilEntreprise),
  page(P.entreprise.offres, OffresEntreprise),
  page(P.entreprise.nouvelleOffre, EditionOffre),
  page(P.entreprise.modifierOffre, EditionOffre),
  page(P.entreprise.candidatures, CandidaturesEntreprise),
])
