import { lazy, type ComponentType } from 'react'
import { createRoute, redirect } from '@tanstack/react-router'
import { MessagePage } from '@/shared/blocs/Etats'
import { load, loadSession } from '@/shared/utils/storage'
import { ROUTE_PATTERNS, ROUTES } from '@/shared/utils/routes'
import { PrefixeLiens } from '@/shared/ui/PrefixeLiens'
import { APERCU_ADMIN } from '@/app/layouts/admin/navigation'
import { AutoEcoleProfil, EcoleProfil, FormationDetail, PermisDetail } from './pages'
import { racine } from './racine'
import { RouteOutlet } from './RouteOutlet'

/*
 * L'administration, sous /admin : son cadre (barre du haut et menu latéral),
 * réservé aux comptes de l'équipe YIBOLO, qui se connectent par /connexion. Ses textes et ses données
 * se chargent à son ouverture (modules/admin/preparer.ts), ses pages à la demande.
 */

type PagesAdmin = typeof import('@/modules/admin/pagesAdmin')
const page = (nom: keyof PagesAdmin) => lazy(() => import('@/modules/admin/pagesAdmin').then((m) => ({ default: m[nom] })))
const AdminLayout = lazy(() => import('@/app/layouts/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))

/** Le cadre commun : les règles d'affichage des cadres de l'application (`app-cadre`), fond et texte du canevas. */
function CadreAdmin() {
  return (
    <div className="app-cadre flex min-h-dvh flex-col bg-background text-foreground">
      <RouteOutlet />
    </div>
  )
}

const admin = createRoute({
  getParentRoute: () => racine,
  path: 'admin',
  beforeLoad: () => import('@/modules/admin/preparer').then((m) => m.preparerAdmin()),
  component: CadreAdmin,
  notFoundComponent: () => <MessagePage type="404" />,
})

/** Le compte gardé dans le navigateur par la connexion du site (lu sans attendre les données). */
const compteGarde = () => load<string | null>('compte', null) ?? loadSession<string | null>('compte', null)

/**
 * Le cadre de l'administration, réservé à l'équipe YIBOLO : un visiteur va à la
 * connexion du site, qui le ramène ensuite ici ; un compte qui n'est pas de
 * l'équipe voit « Accès refusé » (AdminLayout).
 */
const cadre = createRoute({
  getParentRoute: () => admin,
  id: 'cadre',
  beforeLoad: ({ location }) => {
    if (!compteGarde()) throw redirect({ href: ROUTES.signInVers(location.href) })
  },
  component: AdminLayout,
})

const dans = (path: string, nom: keyof PagesAdmin) => createRoute({ getParentRoute: () => cadre, path, component: page(nom) })

/**
 * « Voir la page publique » : la fiche d'une école, d'une formation, d'une
 * auto-école ou d'un permis, telle que les visiteurs la voient, dans le cadre de
 * l'administration (son menu reste) ; en lecture seule (aperçu) ; ses liens y restent.
 */
const apercu = (path: string, Page: ComponentType) =>
  createRoute({
    getParentRoute: () => cadre,
    path: `apercu/${path}`,
    component: () => (
      <PrefixeLiens prefixe={APERCU_ADMIN}>
        <Page />
      </PrefixeLiens>
    ),
  })

export const routesAdmin = admin.addChildren([
  cadre.addChildren([
    dans('/', 'AdminVueEnsemble'),
    dans('statistiques/{-$onglet}', 'AdminStatistiques'),
    dans('utilisateurs/{-$onglet}', 'AdminUtilisateurs'),
    dans('utilisateurs/personnes/$id/{-$onglet}', 'AdminFichePersonne'),
    dans('utilisateurs/ecoles/$id/{-$onglet}', 'AdminFicheEcole'),
    dans('utilisateurs/auto-ecoles/$id/{-$onglet}', 'AdminFicheAutoEcole'),
    dans('utilisateurs/consultants/$id/{-$onglet}', 'AdminFicheConsultant'),
    dans('utilisateurs/entreprises/$id/{-$onglet}', 'AdminFicheEntreprise'),
    dans('moderation/{-$onglet}', 'AdminModeration'),
    dans('signalements/{-$onglet}', 'AdminSignalements'),
    dans('assistance/{-$onglet}', 'AdminAssistance'),
    dans('consultations/{-$onglet}', 'AdminConsultations'),
    dans('referentiels/decoupage-geographique', 'AdminDecoupage'),
    dans('referentiels/{-$onglet}', 'AdminReferentiels'),
    dans('fonctionnalites', 'AdminFonctionnalites'),
    dans('equipe', 'AdminEquipe'),
    dans('parametres/{-$onglet}', 'AdminParametres'),
    apercu(ROUTE_PATTERNS.training, FormationDetail),
    apercu(ROUTE_PATTERNS.license, PermisDetail),
    apercu(ROUTE_PATTERNS.drivingSchool, AutoEcoleProfil),
    apercu(ROUTE_PATTERNS.school, EcoleProfil),
  ]),
])
