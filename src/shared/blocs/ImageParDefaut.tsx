import { cn } from '@/shared/utils/cn'
import { genreDeCivilite, imageParDefaut, type GenreImage } from '@/shared/utils/photos'

/**
 * L'image par défaut, à la place des initiales quand il n'y a ni photo ni logo
 * (décision du 2026-12-14) : silhouette d'une personne selon sa civilité,
 * pictogramme d'une école ou d'une entreprise. Décorative : le nom est écrit à côté.
 * `genre` : 'personne' (avec `civilite`), 'ecole' ou 'entreprise'.
 */
export function ImageParDefaut({ genre = 'personne', civilite, className }: { genre?: 'personne' | 'ecole' | 'entreprise'; civilite?: string; className?: string }) {
  const g: GenreImage = genre === 'personne' ? genreDeCivilite(civilite) : genre
  return <img src={imageParDefaut(g)} alt="" aria-hidden className={cn('size-full object-cover', className)} />
}
