import { data, useCollection } from '@/modules/admin/donnees'
import type { MessageAutomatique, ParametresPlateforme } from '@/modules/admin/types'

/** Les réglages de la plateforme (Paramètres › Plateforme) : table `parametresPlateforme`, une seule ligne. */
export const MESSAGES: MessageAutomatique[] = ['suspension', 'masque', 'reactivation']

const ID = 'plateforme'

/** Les réglages enregistrés. */
export function useReglagesPlateforme(): ParametresPlateforme | undefined {
  return useCollection('parametresPlateforme').find((r) => r.id === ID)
}

export async function enregistrerReglagesPlateforme(r: Omit<ParametresPlateforme, 'id'>) {
  await data.put('parametresPlateforme', { ...r, id: ID })
}
