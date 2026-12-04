import type { ReactNode } from 'react'

/**
 * La barre d'action d'une fiche sur téléphone (comme la page d'une demande
 * d'Autopia) : fixée en bas de l'écran, l'action principale en pleine largeur
 * et, à côté, des boutons d'icône ; cachée sur ordinateur, où les mêmes
 * boutons sont dans la page. Une cale de sa hauteur garde la fin de la page
 * visible au-dessus d'elle ; la bulle d'aide remonte (`data-pied-formulaire`).
 */
export function BarreActionMobile({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="h-20 lg:hidden" />
      <div data-pied-formulaire="" className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-border bg-card/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        {children}
      </div>
    </>
  )
}
