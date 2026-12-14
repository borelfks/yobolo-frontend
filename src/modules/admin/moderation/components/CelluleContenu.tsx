import type { ReactNode } from 'react'
import { Portrait } from '@/shared/blocs/Rangees'

/**
 * La première cellule d'une ligne de modération ou de signalement (canevas
 * « LISTES ») : photo ronde ou initiales, texte en gras (15 px) et, dessous,
 * l'auteur et la date.
 */
export function CelluleContenu({ titre, sous, photo, auteur }: { titre: ReactNode; sous?: ReactNode; photo?: string; auteur?: string }) {
  return (
    <>
      {auteur && <Portrait src={photo || undefined} taille="moyenne" />}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-ui font-bold [overflow-wrap:anywhere] text-foreground">{titre}</span>
        {sous && <span className="text-xs font-medium text-muted-foreground">{sous}</span>}
      </span>
    </>
  )
}

/** Une cellule de texte courant (14 px, gris foncé), qui passe à la ligne si besoin. */
export function CelluleTexte({ children, fort = false }: { children: ReactNode; fort?: boolean }) {
  return <span className={fort ? 'font-bold [overflow-wrap:anywhere] text-foreground-soft' : '[overflow-wrap:anywhere] text-foreground-soft'}>{children}</span>
}
