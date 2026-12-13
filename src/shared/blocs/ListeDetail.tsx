import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'

/**
 * Une liste et le détail de l'élément choisi, côte à côte sur ordinateur (images du client :
 * « Demandes de prestations », « Mes clients ») : on lit et on agit sans changer de page.
 * Sur téléphone, la liste seule, puis le détail seul quand un élément est ouvert (`ouvert`),
 * avec un lien de retour vers la liste (`retour`).
 */
export function ListeDetail({ liste, detail, ouvert, retour }: { liste: ReactNode; detail: ReactNode; ouvert: boolean; retour: { label: string; to: string } }) {
  return (
    <div className="grid items-start gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className={cn('min-w-0', ouvert && 'max-lg:hidden')}>{liste}</div>
      <div className={cn('flex min-w-0 flex-col gap-2 lg:sticky lg:top-[84px]', !ouvert && 'max-lg:hidden')}>
        <Button asChild variant="link-muted" className="self-start px-0 lg:hidden">
          <Lien to={retour.to}>
            <ArrowLeft aria-hidden />
            {retour.label}
          </Lien>
        </Button>
        {detail}
      </div>
    </div>
  )
}
