import type { ReactNode } from 'react'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { FavoritesProvider } from '@/shared/hooks/useFavorites'
import type { FavoriteKind } from '@/shared/types'

const GENRES_ECOLE: FavoriteKind[] = ['offre']

/**
 * Les favoris du compte connecté : chaque compte a les siens, même dans un
 * navigateur partagé. Une école ne garde que des offres d'emploi (pas
 * d'établissements ni de formations, décision du 2026-12-04) ; un consultant,
 * rien pour l'instant (pas de page « Mes favoris » avant son espace).
 */
export function FavorisDuCompte({ children }: { children: ReactNode }) {
  const { account } = useSession()
  return (
    <FavoritesProvider compteId={account?.id} genres={account?.ecoleId ? GENRES_ECOLE : account?.role === 'consultant' ? [] : undefined}>
      {children}
    </FavoritesProvider>
  )
}
