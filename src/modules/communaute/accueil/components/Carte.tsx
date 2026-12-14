import type { ComponentProps, ReactNode } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import { cn } from '@/shared/utils/cn'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'

/**
 * Une carte de l'accueil (canevas) : blanche, bordée, arrondie de 10 px sur
 * ordinateur ; sur téléphone, sur toute la largeur, bordée en haut et en bas.
 */
export function Carte({ element: Element = 'div', className, children, ...props }: { element?: 'div' | 'article' | 'section'; className?: string; children: ReactNode } & Omit<ComponentProps<'div'>, 'className' | 'children'>) {
  return (
    <Element className={cn('border-y border-border bg-card lg:rounded-lg lg:border', className)} {...props}>
      {children}
    </Element>
  )
}

/**
 * Une photo ronde (auteur, expert, compte) ; sans photo, l'image par défaut : la silhouette
 * selon la civilité, ou le pictogramme d'une école ou d'une entreprise (`genre`). `className` donne la taille (`size-12`).
 */
export function PhotoRonde({ src, nom, civilite, genre = 'personne', className }: { src?: string; nom: string; civilite?: string; genre?: 'personne' | 'ecole' | 'entreprise'; className?: string }) {
  return (
    <Avatar className={cn('size-12', className)} title={nom}>
      {src && <AvatarImage src={src} alt="" className="object-cover" />}
      <AvatarFallback>
        <ImageParDefaut genre={genre} civilite={civilite} />
      </AvatarFallback>
    </Avatar>
  )
}
