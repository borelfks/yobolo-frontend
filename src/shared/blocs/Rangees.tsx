import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/shared/utils/cn'

const TONS = {
  rouge: 'bg-destructive-soft text-destructive-hover',
  bleu: 'bg-primary-tint text-primary-strong',
  vert: 'bg-success-soft text-success',
  gris: 'bg-secondary text-foreground-soft',
  ambre: 'bg-warning-soft text-warning-strong',
} as const
export type TonPastille = keyof typeof TONS

/** Une pastille ronde de 40 px avec une icône (signalement, historique…). */
export function Pastille({ icone: Icone, ton }: { icone: LucideIcon; ton: TonPastille }) {
  return (
    <span className={cn('grid size-10 flex-none place-items-center rounded-full', TONS[ton])}>
      <Icone className="size-[18px]" aria-hidden />
    </span>
  )
}

/**
 * Une rangée de liste du canevas (« rangee » : séparée par un trait, 14 px de
 * marge) : ce qui précède (pastille, badge), un titre et son détail, puis ce
 * qui suit (badge, bouton).
 */
export function Rangee({ debut, titre, detail, fin, className }: { debut?: ReactNode; titre: ReactNode; detail?: ReactNode; fin?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-3 border-t border-border py-3.5 first:border-t-0', className)}>
      {debut}
      <span className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
        <b className="text-ui">{titre}</b>
        {detail && <span className="text-xs font-medium text-muted-foreground">{detail}</span>}
      </span>
      {fin}
    </div>
  )
}

/** Initiales sur fond bleu pâle (auteur d'une action, compte sans photo). */
export function Initiales({ texte, taille = 'petite' }: { texte: string; taille?: 'petite' | 'moyenne' | 'grande' }) {
  const tailles = { petite: 'size-8 text-xs', moyenne: 'size-9 text-meta', grande: 'size-[72px] text-2xl' }
  return (
    <span aria-hidden className={cn('grid flex-none place-items-center rounded-full bg-primary-tint font-extrabold text-primary-strong', tailles[taille])}>
      {texte}
    </span>
  )
}

/** Une étape d'une liste chronologique (« etape » : initiales ou pastille, texte, quand). */
export function Etape({ debut, children, quand }: { debut: ReactNode; children: ReactNode; quand?: string }) {
  return (
    <div className="flex gap-3 border-t border-border py-3 first:border-t-0">
      {debut}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm">{children}</span>
        {quand && <span className="text-xs font-medium text-muted-foreground">{quand}</span>}
      </span>
    </div>
  )
}
