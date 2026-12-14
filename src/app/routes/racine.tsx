import { Outlet, createRootRoute } from '@tanstack/react-router'
// Chargée d'emblée : elle sert d'écran de secours si une route plante.
import { ErrorPage } from '@/app/ErrorPage'
import { BasculeEspaceProvider } from '@/app/layouts/espaces/BasculeEspace'

/**
 * La racine : chaque cadre (landing, pages publiques, espace pro, connexion) est une route enfant ;
 * le passage d'un espace à l'autre (menu du compte, gardes des espaces) l'enveloppe.
 */
export const racine = createRootRoute({
  component: () => (
    <BasculeEspaceProvider>
      <Outlet />
    </BasculeEspaceProvider>
  ),
  errorComponent: ErrorPage,
})
