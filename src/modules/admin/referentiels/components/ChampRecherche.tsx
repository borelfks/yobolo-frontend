import { Search } from 'lucide-react'
import { cn } from '@/shared/utils/cn'

/**
 * Le champ « recherche » du canevas (loupe, 44 px), hors d'un TableauDonnees
 * (découpage géographique). Même habillage que la recherche de TableauDonnees :
 * à rapprocher dans un bloc partagé.
 */
export function ChampRecherche({ valeur, onChange, placeholder, className }: { valeur: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <label
      className={cn(
        'flex h-11 min-w-0 items-center gap-2 rounded-sm border border-input bg-card px-3.5 text-muted-foreground focus-within:border-ring focus-within:outline-2 focus-within:outline-ring',
        className,
      )}
    >
      <Search className="size-[18px] flex-none" aria-hidden />
      <input
        type="search"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
        placeholder={placeholder}
        className="min-w-0 flex-1 border-0 bg-transparent text-ui text-foreground outline-none placeholder:text-subtle-foreground"
      />
    </label>
  )
}
