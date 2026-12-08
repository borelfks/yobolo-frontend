import type { ReactNode } from 'react'
import { Navigate } from '@tanstack/react-router'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ROUTES } from '@/shared/utils/routes'
import { HorsPerimetre } from './pages'

/**
 * Les pages de l'Emploi d'une personne : une entreprise est menée à son espace.
 * `ecoles` : les offres (liste et fiche), qu'une école lit aussi, sans postuler
 * (décision du 2026-12-04) ; ailleurs (candidatures, profil professionnel),
 * une école voit « Bientôt disponible ». `consultants` : un consultant y entre
 * aussi (offres, Postuler, Mes candidatures ; pas de profil professionnel).
 */
export function GardeEmploi({ children, ecoles = false, consultants = false }: { children: ReactNode; ecoles?: boolean; consultants?: boolean }) {
  const { account } = useSession()
  if (account?.role === 'entreprise') return <Navigate to={ROUTES.entreprise.root} replace />
  // Le profil professionnel ne concerne pas un consultant : il est mené aux offres.
  if (account?.role === 'consultant' && !consultants) return <Navigate to={ROUTES.emploi} replace />
  if (account && account.role !== 'utilisateur' && !(ecoles && account.ecoleId) && !(consultants && account.role === 'consultant')) return <HorsPerimetre />
  return children
}
