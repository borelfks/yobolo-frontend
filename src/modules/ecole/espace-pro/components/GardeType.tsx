import type { ReactNode } from 'react'
import { Navigate } from '@tanstack/react-router'
import { useMonEcole } from '@/modules/compte/auth/hooks/useSession'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Une page de l'espace pro réservée aux établissements (formations,
 * contenus) ou aux auto-écoles (permis et tarifs, planning) : l'autre type
 * va à la page qui lui correspond (ses permis, ou le tableau de bord).
 */
export function GardeType({ pour, children }: { pour: 'etablissement' | 'auto-ecole'; children: ReactNode }) {
  const { ecole } = useMonEcole()
  const autoEcole = ecole.type === 'Auto-école'
  if (pour === 'etablissement' && autoEcole) return <Navigate to={ROUTES.pro.permis} replace />
  if (pour === 'auto-ecole' && !autoEcole) return <Navigate to={ROUTES.pro.root} replace />
  return <>{children}</>
}
