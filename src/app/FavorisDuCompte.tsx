import type { ReactNode } from 'react'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { FavoritesProvider } from '@/shared/hooks/useFavorites'

/**
 * Les favoris du compte connecté : chacun a les siens, même dans un
 * navigateur partagé. Une école, une entreprise, un consultant en garde aussi
 * (demande du 2026-12-28, dans « Mes favoris » de son espace) ; l'équipe YIBOLO non.
 */
export function FavorisDuCompte({ children }: { children: ReactNode }) {
  const { account } = useSession()
  return (
    <FavoritesProvider compteId={account?.id} genres={account?.role === 'administrateur' ? [] : undefined}>
      {children}
    </FavoritesProvider>
  )
}
