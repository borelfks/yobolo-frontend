import type { ReactNode } from 'react'
import { Navigate } from '@tanstack/react-router'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ROUTES } from '@/shared/utils/routes'
import { HorsPerimetre } from './pages'

/**
 * Les pages de l'Emploi d'une personne : une entreprise est menée à son espace.
 * `ecoles` : les offres (liste et fiche), qu'une école lit aussi, sans postuler
 * (décision du 2026-12-04) ; ailleurs (candidatures, profil professionnel),
 * une école voit « Bientôt disponible ».
 */
export function GardeEmploi({ children, ecoles = false }: { children: ReactNode; ecoles?: boolean }) {
  const { account } = useSession()
  if (account?.role === 'entreprise') return <Navigate to={ROUTES.entreprise.root} replace />
  if (account && account.role !== 'utilisateur' && !(ecoles && account.ecoleId)) return <HorsPerimetre />
  return children
}
