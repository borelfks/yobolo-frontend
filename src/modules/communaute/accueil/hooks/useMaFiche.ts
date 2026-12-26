import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { statutConsultant } from '@/shared/utils/consultation'

/**
 * La fiche du consultant connecté (même en attente), et s'il peut publier (vérifié par YIBOLO).
 * Il publie depuis « Mes publications » (son espace de travail n'ouvre pas le fil de l'accueil).
 */
export function useMaFiche() {
  const { account } = useSession()
  const experts = useCollection('experts')
  const consultantId = account?.role === 'consultant' ? account.consultantId : undefined
  const fiche = consultantId ? experts.find((e) => e.id === consultantId) : undefined
  return { fiche, peutPublier: !!fiche && statutConsultant(fiche) === 'Validé' }
}
