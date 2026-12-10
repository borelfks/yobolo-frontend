import type { ReactNode } from 'react'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { FavoritesProvider } from '@/shared/hooks/useFavorites'
import type { FavoriteKind } from '@/shared/types'

const GENRES_ECOLE: FavoriteKind[] = ['offre']

/**
 * Les favoris du compte connecté : chaque compte a les siens, même dans un
 * navigateur partagé. Une école ne garde que des offres d'emploi (pas
 * d'établissements ni de formations, décision du 2026-12-04) ; un consultant
 * garde tout, comme une personne (demande du 2026-12-08) ; une entreprise n'a
 * pas de « Mes favoris » : elle ne garde rien (pas de cœur).
 */
export function FavorisDuCompte({ children }: { children: ReactNode }) {
  const { account } = useSession()
  return (
    <FavoritesProvider compteId={account?.id} genres={account?.role === 'administrateur' || account?.role === 'entreprise' ? [] : account?.ecoleId ? GENRES_ECOLE : undefined}>
      {children}
    </FavoritesProvider>
  )
}
