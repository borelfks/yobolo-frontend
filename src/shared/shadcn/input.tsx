import * as React from 'react'
import { cn } from '@/shared/utils/cn'
import { remplacerValeur, sansEspacesEnTrop } from '@/shared/utils/espaces'

/** Classes du champ du canevas (44 px, bordure gris-bleu, contour bleu au focus) : partagées par Input, Textarea et SelectTrigger. */
export const champ =
  'w-full min-w-0 rounded-sm border border-input bg-card px-3 text-ui font-medium text-foreground transition-colors outline-none placeholder:font-normal placeholder:text-subtle-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70 aria-invalid:border-destructive aria-invalid:focus-visible:outline-destructive'

/** Les champs dont la saisie est nettoyée en sortant : pas les mots de passe, dates, nombres ni fichiers. */
const NETTOYES = new Set(['text', 'search', 'email', 'tel', 'url'])

/**
 * Un champ du canevas. En le quittant, les espaces en trop sont retirés (début,
 * fin, doubles à l'intérieur ; `sansEspacesEnTrop`), pour toute l'application.
 */
function Input({ className, type, onBlur, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(champ, 'h-11', className)}
      onBlur={(ev) => {
        const el = ev.currentTarget
        if (NETTOYES.has(type ?? 'text') && !el.readOnly) {
          const propre = sansEspacesEnTrop(el.value)
          if (propre !== el.value) remplacerValeur(el, propre)
        }
        onBlur?.(ev)
      }}
      {...props}
    />
  )
}

export { Input }
