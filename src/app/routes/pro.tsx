import { createRoute, type RouteComponent } from '@tanstack/react-router'
import { ProLayout } from '@/app/layouts/ProLayout'
import { ROUTE_PATTERNS as P } from '@/shared/utils/routes'
import { ConsultationsEspace, Contenus, CreerFormation, Dashboard, FavorisEspacePro, Formations, InviterUtilisateur, Parametres, PermisEtTarifs, PlanningSessions, Profil, Publication, Statistiques } from './pages'
import { racine } from './racine'

/** L'espace professionnel École (établissements et auto-écoles) : barre latérale, barre du haut, garde d'accès (ProLayout). */
const cadre = createRoute({ getParentRoute: () => racine, path: P.pro.root, component: ProLayout })

const page = (path: string, Page: RouteComponent) => createRoute({ getParentRoute: () => cadre, path, component: Page })

export const routesPro = cadre.addChildren([
  page('/', Dashboard),
  page(P.pro.profile, Profil),
  page(P.pro.trainings, Formations),
  page(P.pro.newTraining, CreerFormation),
  page(P.pro.editTraining, CreerFormation),
  page(P.pro.publication, Publication),
  page(P.pro.contents, Contenus),
  page(P.pro.statistics, Statistiques),
  page(P.pro.favoris, FavorisEspacePro),
  page(P.consultations, ConsultationsEspace),
  page(P.consultationsDetail, ConsultationsEspace),
  page(P.pro.permis, PermisEtTarifs),
  page(P.pro.planning, PlanningSessions),
  page(P.pro.inviteUser, InviterUtilisateur),
  page(P.pro.settings, Parametres),
])
