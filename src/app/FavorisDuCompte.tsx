import type { ReactNode } from 'react'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { FavoritesProvider } from '@/shared/hooks/useFavorites'

/**
 * Les favoris de la personne connectée, dans son espace personnel : chaque
 * personne a les siens, même dans un navigateur partagé. Un espace (école,
 * entreprise, consultant) est un espace de travail : il ne garde rien
 * (décision du 2026-12-14) ; l'équipe YIBOLO non plus.
 */
export function FavorisDuCompte({ children }: { children: ReactNode }) {
  const { account } = useSession()
  return (
    <FavoritesProvider compteId={account?.id} genres={account && account.role !== 'utilisateur' ? [] : undefined}>
      {children}
    </FavoritesProvider>
  )
}
