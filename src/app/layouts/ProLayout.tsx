import { Navigate, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { PageSpinner } from '@/shared/blocs/Chargement'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ROUTES } from '@/shared/utils/routes'
import { useCollectionWhenReady } from '@/data'
import { CadrePro } from './CadrePro'
import { MenuPro } from './MenuPro'
import { menuPro, rubriqueOuverte } from './navConfig'

/**
 * Le cadre de l'espace professionnel (canevas « Espace professionnel ») :
 * celui de tous les espaces de gestion (`CadrePro`), avec le menu de
 * l'établissement. Un compte = un espace : seul un compte école entre ici.
 */
export function ProLayout() {
  const { t } = useTranslation('layout')
  const { account, pret, compteId } = useSession()
  const { pathname } = useLocation()
  // Le type de l'établissement géré, sans attendre la base : le menu d'une auto-école n'est pas celui d'une école.
  const type = useCollectionWhenReady('etablissements')?.find((e) => e.id === account?.ecoleId)?.type
  // Un compte gardé dans le navigateur : on attend la base pour savoir s'il peut entrer.
  if (compteId && !pret) return <PageSpinner />
  if (!account?.ecoleId) return <Navigate to={ROUTES.signInSchool} replace />
  return <CadrePro Menu={MenuPro} libelleMenu={t('pro.menuMobile')} rubrique={t(rubriqueOuverte(menuPro(type), pathname).labelKey)} />
}
