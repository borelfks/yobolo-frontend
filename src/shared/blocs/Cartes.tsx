import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Pastille, type TonPastille } from '@/shared/blocs/Rangees'
import { cn } from '@/shared/utils/cn'

/**
 * Une carte de section du canevas : fond blanc, bordure, 10 px, 20 px de
 * marge, titre de 18 px (et ce qui l'accompagne à droite : un lien, un total).
 * Sur téléphone, la carte prend toute la largeur (bordures haute et basse).
 */
export function CarteSection({
  titre,
  aside,
  children,
  className,
  id,
  label,
}: {
  titre?: string
  aside?: ReactNode
  children: ReactNode
  className?: string
  id?: string
  /** Nom de la section quand elle n'a pas de titre visible. */
  label?: string
}) {
  const idTitre = id ? `${id}-titre` : undefined
  return (
    <section
      aria-labelledby={titre ? idTitre : undefined}
      aria-label={titre ? undefined : label}
      className={cn('flex min-w-0 flex-col gap-3.5 border-y border-border bg-card p-5 md:rounded-lg md:border', className)}
    >
      {(titre || aside) && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          {titre && (
            <h2 id={idTitre} className="text-lg font-extrabold">
              {titre}
            </h2>
          )}
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}

/** Texte d'appoint à droite d'un titre de section (« 24 formations publiées »). */
export function AideSection({ children }: { children: ReactNode }) {
  return <span className="text-xs font-medium text-muted-foreground">{children}</span>
}

const GRILLES = {
  deux: 'md:grid-cols-2',
  /** « À traiter » (plus large) et « Activité de l'équipe ». */
  traiter: 'md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]',
  quatre: 'grid-cols-2 md:grid-cols-4',
  cinq: 'grid-cols-2 md:grid-cols-5',
} as const

/** Une grille de cartes ou de tuiles, dans les colonnes du canevas. */
export function Grille({ colonnes, children, className }: { colonnes: keyof typeof GRILLES; children: ReactNode; className?: string }) {
  const tuiles = colonnes === 'quatre' || colonnes === 'cinq'
  return <div className={cn('grid min-w-0', tuiles ? 'gap-2.5' : 'gap-2 md:gap-4', GRILLES[colonnes], className)}>{children}</div>
}

/** Sens d'une évolution : vert (hausse), rouge (baisse), gris (neutre). */
export type Tendance = 'hausse' | 'baisse' | 'neutre'

const TENDANCES: Record<Tendance, string> = { hausse: 'text-success', baisse: 'text-destructive-hover', neutre: 'text-muted-foreground' }

/**
 * Une tuile de chiffre clé (fond gris pâle) : nom, valeur, détail coloré selon la tendance.
 * `icone` (et son `ton`) : une pastille à gauche, comme les tuiles de l'espace du consultant (images du client).
 */
export function TuileChiffre({ nom, valeur, detail, tendance = 'neutre', grande = false, icone, ton = 'bleu', className }: { nom: string; valeur: string; detail?: string; tendance?: Tendance; grande?: boolean; icone?: LucideIcon; ton?: TonPastille; className?: string }) {
  const texte = (
    <>
      <span className="text-meta font-semibold text-muted-foreground">{nom}</span>
      <b className={cn('font-extrabold tracking-[-0.02em] break-words', grande ? 'text-titre-md' : 'text-titre-sm')}>{valeur}</b>
      {detail && <span className={cn('text-xs font-bold', TENDANCES[tendance])}>{detail}</span>}
    </>
  )
  if (!icone)
    return <span className={cn('flex min-w-0 flex-col gap-0.5 rounded-lg bg-muted px-4 py-3.5 text-foreground no-underline', className)}>{texte}</span>
  return (
    <span className={cn('flex min-w-0 items-center gap-3 rounded-lg border border-border bg-card px-4 py-3.5 text-foreground no-underline', className)}>
      <Pastille icone={icone} ton={ton} carree />
      <span className="flex min-w-0 flex-col gap-0.5">{texte}</span>
    </span>
  )
}

/** L'ancre d'une tuile cliquable (lien typé : `TuileLien`, liensPage.ts). */
export function AncreTuile({ className, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a {...props} className={cn('block rounded-lg no-underline outline-none hover:[&>span]:bg-accent focus-visible:outline-2 focus-visible:outline-ring', className)}>
      {children}
    </a>
  )
}
