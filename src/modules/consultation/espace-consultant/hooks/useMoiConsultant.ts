import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'

/** Le consultant connecté (sa fiche dans `experts`), pour son espace. */
export function useMoiConsultant() {
  const { account } = useSession()
  const experts = useCollection('experts')
  return experts.find((e) => e.id === account?.consultantId)
}
