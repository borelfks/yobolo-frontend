import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { photoDePersonne, replierSur } from '@/shared/utils/photos'

const TONS = {
  rouge: 'bg-destructive-soft text-destructive-hover',
  bleu: 'bg-primary-tint text-primary-strong',
  vert: 'bg-success-soft text-success',
  gris: 'bg-secondary text-foreground-soft',
  ambre: 'bg-warning-soft text-warning-strong',
  violet: 'bg-tone-violet-soft text-tone-violet',
  orange: 'bg-tone-orange-soft text-tone-orange',
} as const
export type TonPastille = keyof typeof TONS

/** Une pastille ronde de 40 px avec une icône (signalement, historique…), ou carrée de 36 px si `carree`. */
export function Pastille({ icone: Icone, ton, carree = false }: { icone: LucideIcon; ton: TonPastille; carree?: boolean }) {
  return (
    <span className={cn('grid flex-none place-items-center', carree ? 'size-9 rounded-lg' : 'size-10 rounded-full', TONS[ton])}>
      <Icone className="size-[18px]" aria-hidden />
    </span>
  )
}

/**
 * Une rangée de liste du canevas (« rangee » : séparée par un trait, 14 px de
 * marge) : ce qui précède (pastille, badge), un titre et son détail, puis ce
 * qui suit (badge, bouton). `compacte` : dans une colonne étroite, tout reste sur une ligne
 * (le texte se resserre au lieu de passer sous la pastille).
 */
export function Rangee({ debut, titre, detail, fin, compacte = false, className }: { debut?: ReactNode; titre: ReactNode; detail?: ReactNode; fin?: ReactNode; compacte?: boolean; className?: string }) {
  return (
    <div className={cn('flex items-center gap-3 border-t border-border py-3.5 first:border-t-0', compacte ? 'flex-nowrap' : 'flex-wrap', className)}>
      {debut}
      <span className={cn('flex min-w-0 flex-col gap-0.5', compacte ? 'flex-1 break-words' : 'flex-[1_1_220px]')}>
        <b className="text-ui">{titre}</b>
        {detail && <span className="text-xs font-medium text-muted-foreground">{detail}</span>}
      </span>
      {fin}
    </div>
  )
}

/**
 * La photo ronde d'une personne dans une liste (candidat, utilisateur, membre de l'équipe),
 * aux tailles d'`Initiales` ; sans photo, sa silhouette selon sa civilité (décision du 2026-12-14).
 */
export function Portrait({ src, civilite, taille = 'petite' }: { src?: string; civilite?: string; taille?: 'petite' | 'moyenne' | 'grande' }) {
  const tailles = { petite: 'size-8', moyenne: 'size-9', grande: 'size-[72px]' }
  return <img src={photoDePersonne(src, civilite)} alt="" aria-hidden onError={replierSur(photoDePersonne(undefined, civilite))} className={cn('flex-none rounded-full bg-card object-cover', tailles[taille])} />
}

/** Initiales sur fond bleu pâle (un code, un sigle). */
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
