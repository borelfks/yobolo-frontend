import type { ReactNode } from 'react'
import { cn } from '@/shared/utils/cn'

/**
 * Une partie d'une étape de l'inscription : un titre, une aide facultative et
 * ses champs ; un filet la sépare de la précédente (sauf la première).
 */
export function SectionInscription({ id, titre, aide, premiere = false, children }: { id: string; titre: ReactNode; aide?: ReactNode; premiere?: boolean; children: ReactNode }) {
  return (
    <section className={cn('flex flex-col gap-2.5', !premiere && 'border-t border-border pt-3.5')} aria-labelledby={id}>
      <div className="flex flex-col gap-0.5">
        <h3 id={id} className="text-base font-bold text-foreground">
          {titre}
        </h3>
        {aide && <p className="text-xs font-medium text-muted-foreground">{aide}</p>}
      </div>
      {children}
    </section>
  )
}
