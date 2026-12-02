import { lazy } from 'react'
import { createRoute, redirect } from '@tanstack/react-router'
import { MessagePage } from '@/shared/blocs/Etats'
import { idSession } from '@/modules/admin/auth/session'
import { racine } from './racine'
import { RouteOutlet } from './RouteOutlet'

/*
 * L'administration, sous /admin : sa connexion, puis son cadre (barre du haut et
 * menu latéral) réservé aux administrateurs connectés. Ses textes et ses données
 * se chargent à son ouverture (modules/admin/preparer.ts), ses pages à la demande.
 */

type PagesAdmin = typeof import('@/modules/admin/pagesAdmin')
const page = (nom: keyof PagesAdmin) => lazy(() => import('@/modules/admin/pagesAdmin').then((m) => ({ default: m[nom] })))
const AdminLayout = lazy(() => import('@/app/layouts/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const ConnexionAdmin = lazy(() => import('@/modules/admin/auth/pages/Connexion').then((m) => ({ default: m.Connexion })))

/** L'adresse demandée avant la connexion, gardée dans `?retour=`. */
type RechercheConnexion = { retour?: string }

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

const connexion = createRoute({
  getParentRoute: () => admin,
  path: 'connexion',
  validateSearch: (s: Record<string, unknown>): RechercheConnexion => ({ retour: typeof s.retour === 'string' ? s.retour : undefined }),
  beforeLoad: () => {
    if (idSession()) throw redirect({ to: '/admin' })
  },
  component: ConnexionAdmin,
})

/** Le cadre de l'administration, réservé aux administrateurs connectés (sinon : la connexion, puis la page demandée). */
const cadre = createRoute({
  getParentRoute: () => admin,
  id: 'cadre',
  beforeLoad: ({ location }) => {
    if (!idSession()) throw redirect({ to: '/admin/connexion', search: { retour: location.href } })
  },
  component: AdminLayout,
})

const dans = (path: string, nom: keyof PagesAdmin) => createRoute({ getParentRoute: () => cadre, path, component: page(nom) })

export const routesAdmin = admin.addChildren([
  connexion,
  cadre.addChildren([
    dans('/', 'AdminVueEnsemble'),
    dans('statistiques/{-$onglet}', 'AdminStatistiques'),
    dans('utilisateurs/{-$onglet}', 'AdminUtilisateurs'),
    dans('utilisateurs/personnes/$id/{-$onglet}', 'AdminFichePersonne'),
    dans('utilisateurs/ecoles/$id/{-$onglet}', 'AdminFicheEcole'),
    dans('utilisateurs/auto-ecoles/$id/{-$onglet}', 'AdminFicheAutoEcole'),
    dans('utilisateurs/consultants/$id/{-$onglet}', 'AdminFicheConsultant'),
    dans('moderation/{-$onglet}', 'AdminModeration'),
    dans('signalements/{-$onglet}', 'AdminSignalements'),
    dans('assistance/{-$onglet}', 'AdminAssistance'),
    dans('referentiels/decoupage-geographique', 'AdminDecoupage'),
    dans('referentiels/{-$onglet}', 'AdminReferentiels'),
    dans('fonctionnalites', 'AdminFonctionnalites'),
    dans('equipe', 'AdminEquipe'),
    dans('parametres/{-$onglet}', 'AdminParametres'),
  ]),
])
