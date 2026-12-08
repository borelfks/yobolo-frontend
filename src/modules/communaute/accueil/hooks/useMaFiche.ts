import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { statutConsultant } from '@/shared/utils/consultation'

/** La fiche du consultant connecté (même en attente), et s'il peut publier (vérifié par YIBOLO). */
export function useMaFiche() {
  const { account } = useSession()
  const experts = useCollection('experts')
  const fiche = account?.role === 'consultant' && account.consultantId ? experts.find((e) => e.id === account.consultantId) : undefined
  return { fiche, peutPublier: !!fiche && statutConsultant(fiche) === 'Validé' }
}

