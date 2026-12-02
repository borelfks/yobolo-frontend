import type { ReactNode } from 'react'

/**
 * L'encadré « conseil » du canevas (« Bon à savoir », « Comment ça marche »,
 * « Rôle : Administrateur ») : fond bleu pâle, titre en gras puis le texte.
 * Mêmes classes que le conseil de `TableauDonnees`.
 */
export function Conseil({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-2.5 gap-y-1.5 rounded-md bg-primary-soft px-3.5 py-3 text-sm text-primary-strong">
      <b>{titre}</b>
      <span>{children}</span>
    </div>
  )
}
