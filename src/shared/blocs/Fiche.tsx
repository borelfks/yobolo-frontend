import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { Etablissement } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { imageParDefaut, photoDePersonne, replierSur } from '@/shared/utils/photos'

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
export function TitreCarte({ children, className, id, niveau = 2, icone: Icone }: { children: ReactNode; className?: string; id?: string; niveau?: 2 | 3; /** Une icône bleue devant le titre. */ icone?: LucideIcon }) {
  const Balise = niveau === 2 ? 'h2' : 'h3'
  return (
    <Balise id={id} className={cn(niveau === 2 ? 'text-lg font-bold' : 'text-base font-bold', 'text-foreground', Icone && 'flex items-center gap-2', className)}>
      {Icone && <Icone className="size-5 shrink-0 text-primary" aria-hidden />}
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

/**
 * Le logo d'une école (ou la photo d'une entreprise, d'une personne) ; sans image, l'image par
 * défaut (décision du 2026-12-14) : pictogramme d'une école ou d'une entreprise, silhouette d'une
 * personne selon sa civilité (`genre`, `civilite`).
 */
export function LogoEcole({ src, nom, alt, genre = 'ecole', civilite, className }: { src?: string; nom: string; /** Texte de remplacement (décoratif s'il est absent). */ alt?: string; genre?: 'ecole' | 'entreprise' | 'personne'; civilite?: string; className?: string }) {
  const defaut = genre === 'personne' ? photoDePersonne(undefined, civilite) : imageParDefaut(genre)
  return <img src={src || defaut} alt={alt ?? ''} title={src ? undefined : nom} onError={replierSur(defaut)} className={cn('bg-card object-cover', className)} />
}

/** L'établissement d'une formation (ou l'entreprise d'une offre) : logo, nom, type et lieu. */
export function EtablissementDeFormation({ e, infos, taille = 'sm', entreprise = false }: { e: Pick<Etablissement, 'nom' | 'logo' | 'vignette'>; infos: string; taille?: 'sm' | 'md'; /** L'entreprise d'une offre : son pictogramme sans logo. */ entreprise?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoEcole src={e.logo ?? e.vignette} nom={e.nom} genre={entreprise ? 'entreprise' : 'ecole'} className={cn('flex-none rounded-md border border-border text-xs', taille === 'sm' ? 'size-10' : 'size-12')} />
      <span className="flex flex-col gap-0.5">
        <b className="text-sm leading-[1.3] text-foreground">{e.nom}</b>
        <span className={cn('text-muted-foreground', taille === 'sm' ? 'text-meta' : 'text-xs')}>{infos}</span>
      </span>
    </span>
  )
}
