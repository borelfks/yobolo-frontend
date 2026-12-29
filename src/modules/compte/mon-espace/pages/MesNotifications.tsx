import { Navigate } from '@tanstack/react-router'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ROUTES } from '@/shared/utils/routes'

/**
 * `/notifications` : les notifications se lisent dans les Paramètres de chaque
 * compte, avec leurs réglages (demande du 2026-12-28) : la personne dans
 * « Paramètres », l'école, l'entreprise et le consultant dans ceux de leur espace.
 * Cette adresse (liens des notifications, anciens liens) y mène.
 */
export function MesNotifications() {
  const { account } = useSession()
  if (!account) return <Navigate to={ROUTES.signIn} replace />
  if (account.ecoleId) return <Navigate to={ROUTES.pro.settings('notifications')} replace />
  if (account.role === 'entreprise') return <Navigate to={ROUTES.entreprise.parametres('notifications')} replace />
  if (account.role === 'consultant') return <Navigate to={ROUTES.espaceConsultant.parametres('notifications')} replace />
  if (account.role === 'utilisateur') return <Navigate to={ROUTES.parametres('notifications')} replace />
  return <Navigate to={account.home} replace />
}
