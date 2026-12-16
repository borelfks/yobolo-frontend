import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'

/**
 * Une liste façon boîte de réception (demande du 2026-12-16 : « le listing ne
 * doit pas se présenter comme ça, trouve une manière plus simple et propre ») :
 * une seule carte, une ligne fine par élément, séparées par un filet ; la ligne
 * ouverte est surlignée. « Demandes de prestations », « Mes clients ».
 */
export function ListeBoite({ label, children, cartes = false }: { label: string; children: ReactNode; /** Une carte par ligne, séparées (« Demandes de prestations »). */ cartes?: boolean }) {
  return (
    <ul aria-label={label} className={cartes ? 'flex flex-col gap-2' : 'flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-card'}>
      {children}
    </ul>
  )
}

/**
 * Une ligne de la liste : l'image (photo, logo), le nom et, à droite, l'heure ;
 * le sujet ; une ligne de détails et l'état. `nonLue` : en gras, avec un point
 * bleu (une demande jamais ouverte).
 */
export function LigneBoite({ vers, active, image, nom, droite, sujet, details, etat, nonLue = false, nonLueLabel, large = false }: { vers: string; active: boolean; /** Toute la largeur de la page : sur ordinateur, l'état et l'heure en colonnes à droite. */ large?: boolean; image: ReactNode; nom: ReactNode; droite?: ReactNode; sujet?: ReactNode; details?: ReactNode; etat?: ReactNode; nonLue?: boolean; /** Ce que dit le point bleu aux lecteurs d'écran. */ nonLueLabel?: string }) {
  if (large)
    return (
      <li>
        <Lien to={vers} className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3.5 no-underline transition-colors hover:border-primary sm:gap-4">
          <span className="shrink-0">{image}</span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={cn('flex min-w-0 items-center gap-1.5 text-sm text-foreground', nonLue ? 'font-extrabold' : 'font-semibold')}>
              {nonLue && <span role="img" aria-label={nonLueLabel} className="size-2 shrink-0 rounded-full bg-primary" />}
              <span className="truncate">{sujet}</span>
            </span>
            <span className="truncate text-xs text-muted-foreground">{[nom, details].filter(Boolean).map((x, i) => (i ? <span key={i}> · {x}</span> : <span key={i} className={cn(nonLue && 'font-bold text-foreground')}>{x}</span>))}</span>
            {etat && <span className="mt-1 md:hidden">{etat}</span>}
          </span>
          {etat && <span className="hidden w-44 shrink-0 md:block">{etat}</span>}
          {droite && <span className={cn('w-24 shrink-0 text-right text-xs', nonLue ? 'font-bold text-primary' : 'text-muted-foreground')}>{droite}</span>}
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </Lien>
      </li>
    )
  return (
    <li>
      <Lien
        to={vers}
        aria-current={active ? 'true' : undefined}
        className={cn('relative flex items-start gap-3 px-4 py-3 no-underline transition-colors hover:bg-row-hover', active && 'bg-primary-wash hover:bg-primary-wash')}
      >
        {active && <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-primary" />}
        <span className="shrink-0">{image}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center justify-between gap-2">
            <span className={cn('flex min-w-0 items-center gap-1.5 text-sm text-foreground', nonLue ? 'font-extrabold' : 'font-semibold')}>
              {nonLue && <span role="img" aria-label={nonLueLabel} className="size-2 shrink-0 rounded-full bg-primary" />}
              <span className="truncate">{nom}</span>
            </span>
            {droite && <span className={cn('shrink-0 text-xs', nonLue ? 'font-bold text-primary' : 'text-muted-foreground')}>{droite}</span>}
          </span>
          {sujet && <span className={cn('truncate text-sm', nonLue ? 'font-bold text-foreground' : 'text-foreground-soft')}>{sujet}</span>}
          {(details || etat) && (
            <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="min-w-0 truncate">{details}</span>
              {etat && <span className="shrink-0">{etat}</span>}
            </span>
          )}
        </span>
      </Lien>
    </li>
  )
}
