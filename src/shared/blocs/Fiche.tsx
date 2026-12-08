import type { ReactNode } from 'react'
import type { Etablissement } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { initials } from '@/shared/utils/format'

/*
 * Les briques d'une fiche (école, formation, offre d'emploi), communes au
 * site et à l'administration : un seul code.
 */

/**
 * Une carte de page : blanche, bordée et arrondie sur ordinateur ; sur
 * téléphone, sur toute la largeur avec un filet en haut et en bas (canevas).
 */
export function Carte({ children, className, as: Balise = 'section', ...props }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'aside'; id?: string; 'aria-labelledby'?: string; 'aria-label'?: string }) {
  return (
    <Balise className={cn('flex flex-col gap-3 border-y border-border bg-card p-5 sm:rounded-lg sm:border', className)} {...props}>
      {children}
    </Balise>
  )
}

/** Titre d'une carte (18 px, en gras). */
export function TitreCarte({ children, className, id, niveau = 2 }: { children: ReactNode; className?: string; id?: string; niveau?: 2 | 3 }) {
  const Balise = niveau === 2 ? 'h2' : 'h3'
  return (
    <Balise id={id} className={cn(niveau === 2 ? 'text-lg font-bold' : 'text-base font-bold', 'text-foreground', className)}>
      {children}
    </Balise>
  )
}

/** Une tuile « fait » : petit libellé gris, valeur en gras ; une icône facultative dans un carré blanc. */
export function Fait({ libelle, valeur, icone, className }: { libelle?: string; valeur: ReactNode; icone?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5 rounded-md bg-muted p-3', className)}>
      {icone && <span className="grid size-9 flex-none place-items-center rounded-md bg-card text-primary [&_svg]:size-[18px]">{icone}</span>}
      <span className="flex flex-col gap-0.5 text-xs font-semibold text-muted-foreground">
        {libelle}
        <b className="text-sm text-foreground">{valeur}</b>
      </span>
    </div>
  )
}

/** Le logo d'une école : son image, sinon ses initiales sur fond bleu pâle. */
export function LogoEcole({ src, nom, alt, className }: { src?: string; nom: string; /** Texte de remplacement (décoratif s'il est absent). */ alt?: string; className?: string }) {
  return src ? (
    <img src={src} alt={alt ?? ''} className={cn('bg-card object-cover', className)} />
  ) : (
    <span role={alt ? 'img' : undefined} aria-label={alt} aria-hidden={alt ? undefined : true} className={cn('grid place-items-center bg-primary-tint font-extrabold text-primary-strong', className)}>
      {initials(nom)}
    </span>
  )
}

/** L'établissement d'une formation (ou l'entreprise d'une offre) : logo, nom, type et lieu. */
export function EtablissementDeFormation({ e, infos, taille = 'sm' }: { e: Pick<Etablissement, 'nom' | 'logo' | 'vignette'>; infos: string; taille?: 'sm' | 'md' }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoEcole src={e.logo ?? e.vignette} nom={e.nom} className={cn('flex-none rounded-md border border-border text-xs', taille === 'sm' ? 'size-10' : 'size-12')} />
      <span className="flex flex-col gap-0.5">
        <b className="text-sm leading-[1.3] text-foreground">{e.nom}</b>
        <span className={cn('text-muted-foreground', taille === 'sm' ? 'text-meta' : 'text-xs')}>{infos}</span>
      </span>
    </span>
  )
}
