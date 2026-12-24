import { useTranslation } from 'react-i18next'
import type { LucideIcon } from 'lucide-react'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'

/** Une carte de la rangée : son libellé, son nombre (facultatif), son icône et sa teinte, sa page. */
export type CarteLien = { cle: string; libelle: string; nombre?: number; icone: LucideIcon; pastille: string; vers: string; actif: boolean }

/**
 * La rangée de cartes en haut d'une page de l'École (maquette, pages 4 et 18
 * à 20) : une carte par lien (les types de la page École ; la liste, les
 * filières, les diplômes… d'un type), la carte courante en bleu. Six par
 * ligne sur ordinateur, trois par ligne sur téléphone, compactes (icône
 * au-dessus du nom). `quatre` : quatre cartes, deux par ligne sur téléphone
 * et quatre sur ordinateur (les types d'offre de l'Emploi).
 */
export function CartesLiens({ cartes, aria, className, quatre = false }: { cartes: CarteLien[]; aria: string; className?: string; quatre?: boolean }) {
  const { t } = useTranslation('schools')
  return (
    <nav aria-label={aria} className={className}>
      <ul className={cn('grid gap-2 px-4 sm:gap-2.5 sm:px-0', quatre ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 lg:grid-cols-6')}>
        {cartes.map(({ cle, libelle, nombre, icone: Icone, pastille, vers, actif }) => (
          <li key={cle} className="flex min-w-0">
            <Lien
              to={vers}
              aria-current={actif ? 'page' : undefined}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-lg border px-1.5 py-2.5 text-center no-underline transition-colors motion-reduce:transition-none sm:flex-row sm:justify-start sm:gap-3 sm:px-3.5 sm:py-3 sm:text-left',
                actif ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:border-primary hover:shadow-card-hover',
              )}
            >
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-full sm:size-11', actif ? 'bg-primary-foreground/15' : pastille)}>
                <Icone className="size-[18px] sm:size-[22px]" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-meta leading-tight font-extrabold sm:text-ui">{libelle}</span>
                {nombre !== undefined && <span className={cn('text-legende font-semibold sm:text-meta', actif ? 'text-primary-foreground' : 'text-muted-foreground')}>{t('ui.nombreCarte', { n: num(nombre) })}</span>}
              </span>
            </Lien>
          </li>
        ))}
      </ul>
    </nav>
  )
}
