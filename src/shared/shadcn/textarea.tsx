import * as React from 'react'
import { cn } from '@/shared/utils/cn'
import { champ } from './input'
import { remplacerValeur, texteSansEspacesEnTrop } from '@/shared/utils/espaces'

/** Une zone de texte du canevas. En la quittant, les espaces en trop sont retirés ; les retours à la ligne restent (`texteSansEspacesEnTrop`). */
function Textarea({ className, onBlur, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(champ, 'min-h-[120px] resize-y py-2.5 leading-normal', className)}
      onBlur={(ev) => {
        const el = ev.currentTarget
        if (!el.readOnly) {
          const propre = texteSansEspacesEnTrop(el.value)
          if (propre !== el.value) remplacerValeur(el, propre)
        }
        onBlur?.(ev)
      }}
      {...props}
    />
  )
}

export { Textarea }
