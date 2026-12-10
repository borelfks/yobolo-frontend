import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { typeClientDe } from '@/shared/utils/reservations'

/**
 * Le client connecté, tel que le consultant le voit : une personne ou un
 * consultant (son nom), une entreprise (sa raison sociale), une école (le nom
 * de l'établissement). `soiMeme` : c'est le consultant `expertId` lui-même.
 */
export function useClient(expertId?: string) {
  const { account } = useSession()
  const entreprises = useCollection('entreprises')
  const etablissements = useCollection('etablissements')
  if (!account) return null
  const nom = account.entrepriseId ? (entreprises.find((e) => e.id === account.entrepriseId)?.nom ?? account.name) : account.ecoleId ? (etablissements.find((e) => e.id === account.ecoleId)?.nom ?? account.name) : account.name
  return { compte: account, nom, type: typeClientDe(account), soiMeme: !!expertId && account.consultantId === expertId }
}
