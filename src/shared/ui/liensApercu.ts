import { createContext, useContext } from 'react'

/*
 * Le préfixe des liens d'une fiche publique ouverte dans l'administration
 * (« Voir la page publique » : `/admin/apercu/ecoles/…`) : ses onglets, ses
 * formations et ses permis restent dans l'aperçu, avec le menu de l'admin.
 */
export const PrefixeLiensContext = createContext('')

/** Les adresses des fiches publiques de l'École, que l'aperçu de l'admin reprend. */
const FICHES = '/ecoles/'

/** L'adresse d'un lien, préfixée quand la page est un aperçu de l'administration. */
export function usePrefixeLien(to: string) {
  const prefixe = useContext(PrefixeLiensContext)
  return prefixe && to.startsWith(FICHES) ? `${prefixe}${to}` : to
}
