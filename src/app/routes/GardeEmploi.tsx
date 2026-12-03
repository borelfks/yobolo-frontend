import type { ReactNode } from 'react'
import { Navigate } from '@tanstack/react-router'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ROUTES } from '@/shared/utils/routes'
import { HorsPerimetre } from './pages'

/**
 * Les pages de l'Emploi d'une personne (offres, candidatures, profil
 * professionnel) : une entreprise est menée à son espace ; une école voit
 * « Bientôt disponible » (l'Emploi n'est pas encore ouvert aux écoles).
 */
export function GardeEmploi({ children }: { children: ReactNode }) {
  const { account } = useSession()
  if (account?.role === 'entreprise') return <Navigate to={ROUTES.entreprise.root} replace />
  if (account && account.role !== 'utilisateur') return <HorsPerimetre />
  return children
}
