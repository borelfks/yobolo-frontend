import type { ReactNode } from 'react'
import { PrefixeLiensContext } from './liensApercu'

/** Les liens des fiches publiques de son contenu passent par `prefixe` (aperçu de l'administration). */
export function PrefixeLiens({ prefixe, children }: { prefixe: string; children: ReactNode }) {
  return <PrefixeLiensContext value={prefixe}>{children}</PrefixeLiensContext>
}
