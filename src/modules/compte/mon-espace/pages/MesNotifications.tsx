import { Navigate } from '@tanstack/react-router'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { ListeNotifications } from '@/modules/compte/mon-espace/components/ListeNotifications'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonList, SkeletonZone } from '@/shared/blocs/Squelettes'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Notifications » (canevas : 1. Toutes, 2. Non lues ; le filtre est dans
 * l'adresse, `?filtre=non-lues`) : « Nouvelles » (non lues) puis « Plus tôt »,
 * « Tout marquer comme lu », et le lien vers les paramètres des notifications.
 */
export function MesNotifications() {
  const { account } = useSession()
  if (!account) return <Navigate to={ROUTES.signIn} replace />
  // Une école ou une entreprise lit ses notifications dans les paramètres de son espace (comme sa cloche).
  if (account.ecoleId) return <Navigate to={ROUTES.pro.settings('notifications')} replace />
  if (account.role === 'entreprise') return <Navigate to={ROUTES.entreprise.parametres('notifications')} replace />
  // Un consultant (son espace viendra avec la Consultation) lit ses notifications ici, comme une personne.
  if (account.role !== 'utilisateur' && account.role !== 'consultant') return <Navigate to={account.home} replace />
  return (
    <CadreMonCompte page="notifications">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonList rows={3} />
          </SkeletonZone>
        }
      >
        <ListeNotifications compteId={account.id} adresse={ROUTES.notifications} reglages={account.role === 'consultant' ? undefined : ROUTES.parametres('notifications')} />
      </ChargementDonnees>
    </CadreMonCompte>
  )
}
