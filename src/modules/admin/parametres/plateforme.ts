import { data, useCollection } from '@/data'
import type { MessageAutomatique, ParametresPlateforme } from '@/shared/types'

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
