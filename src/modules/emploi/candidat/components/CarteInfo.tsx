import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Carte } from '@/shared/blocs/Fiche'

/**
 * Une carte d'information de la page d'une entreprise (image du client :
 * À propos, Domaines d’activité, Localisation) : l'icône dans un rond à
 * gauche, puis le titre et le contenu.
 */
export function CarteInfo({ icone: Icone, titre, children }: { icone: LucideIcon; titre: string; children: ReactNode }) {
  return (
    <Carte className="flex-row items-start gap-3.5">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-tint text-primary">
        <Icone className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 className="text-base font-bold text-foreground">{titre}</h2>
        {children}
      </div>
    </Carte>
  )
}
