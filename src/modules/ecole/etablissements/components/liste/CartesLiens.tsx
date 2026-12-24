import { useTranslation } from 'react-i18next'
import type { LucideIcon } from 'lucide-react'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'

/** Une carte de la rangée : son libellé (et sa forme courte sur téléphone), son nombre (facultatif), son icône et sa teinte, sa page. */
export type CarteLien = { cle: string; libelle: string; court?: string; nombre?: number; icone: LucideIcon; pastille: string; vers: string; actif: boolean }

/**
 * La rangée de cartes en haut d'une page de l'École (maquette, pages 4 et 18
 * à 20) : une carte par lien (les types de la page École ; la liste, les
 * filières, les diplômes… d'un type), la carte courante en bleu. Six par
 * ligne sur ordinateur, trois par ligne sur téléphone, compactes (icône
 * au-dessus du nom). `trois` : trois cartes sur ordinateur et, sur
 * téléphone, une rangée de petits onglets (icône, nom court et nombre) qui
 * défile de côté (les types d'offre de l'Emploi, comme l'image du client).
 */
export function CartesLiens({ cartes, aria, className, trois = false }: { cartes: CarteLien[]; aria: string; className?: string; trois?: boolean }) {
  const { t } = useTranslation('schools')
  return (
    <nav aria-label={aria} className={className}>
      <ul className={cn('gap-2 px-4 sm:grid sm:gap-2.5 sm:px-0', trois ? 'flex overflow-x-auto [scrollbar-width:none] sm:grid-cols-3' : 'grid grid-cols-3 lg:grid-cols-6')}>
        {cartes.map(({ cle, libelle, court, nombre, icone: Icone, pastille, vers, actif }) => (
          <li key={cle} className={cn('flex', trois ? 'flex-none sm:min-w-0' : 'min-w-0')}>
            <Lien
              to={vers}
              aria-current={actif ? 'page' : undefined}
              className={cn(
                'flex min-w-0 flex-1 items-center rounded-lg border no-underline transition-colors motion-reduce:transition-none sm:flex-row sm:justify-start sm:gap-3 sm:px-3.5 sm:py-3 sm:text-left',
                trois ? 'h-9 gap-1.5 px-3 sm:h-auto' : 'flex-col justify-center gap-1.5 px-1.5 py-2.5 text-center',
                actif ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:border-primary hover:shadow-card-hover',
              )}
            >
              <span className={cn('grid shrink-0 place-items-center rounded-full sm:size-11', trois ? 'max-sm:bg-transparent' : 'size-9', actif ? 'bg-primary-foreground/15' : pastille)}>
                <Icone className={cn('sm:size-[22px]', trois ? 'size-4' : 'size-[18px]')} aria-hidden />
              </span>
              <span className={cn('flex min-w-0', trois ? 'items-baseline gap-1 sm:flex-col sm:gap-0' : 'flex-col')}>
                <span className={cn('leading-tight font-extrabold sm:text-ui', trois ? 'text-meta whitespace-nowrap sm:whitespace-normal' : 'text-meta')}>
                  {court ? (
                    <>
                      <span className="sm:hidden">{court}</span>
                      <span className="max-sm:hidden">{libelle}</span>
                    </>
                  ) : (
                    libelle
                  )}
                </span>
                {nombre !== undefined && <span className={cn('text-legende font-semibold sm:text-meta', actif ? 'text-primary-foreground' : 'text-muted-foreground')}>{t('ui.nombreCarte', { n: num(nombre) })}</span>}
              </span>
            </Lien>
          </li>
        ))}
      </ul>
    </nav>
  )
}
