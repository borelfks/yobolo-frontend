import { Children, Fragment, type AnchorHTMLAttributes, type ReactNode, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { tabTriggerClasses } from '@/shared/shadcn/tabs'
import { cn } from '@/shared/utils/cn'

/**
 * L'en-tête d'une page de l'admin (toutes les planches) : une carte avec, en
 * haut, ce qui est propre à une fiche (bannière, photo), puis le fil
 * d'Ariane, le titre (26 px), le sous-titre, les actions à droite et les
 * onglets soulignés en bas.
 */
export function EntetePage({
  fil,
  titre,
  sousTitre,
  actions,
  onglets,
  haut,
}: {
  fil?: ReactNode
  titre: string
  sousTitre?: string
  actions?: ReactNode
  onglets?: ReactNode
  haut?: ReactNode
}) {
  return (
    <section className="overflow-hidden border-y border-border bg-card md:rounded-lg md:border">
      {haut}
      <div className={cn('flex flex-col gap-2.5 px-5 pt-4', onglets ? 'pb-0' : 'pb-[18px]')}>
        {fil}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1">
            <h1 className="text-titre-sm font-extrabold tracking-[-0.01em] md:text-titre-md">{titre}</h1>
            {sousTitre && <p className="text-sm text-muted-foreground">{sousTitre}</p>}
          </div>
          {actions && <div className="relative flex w-full flex-wrap items-center gap-2 md:w-auto md:justify-end">{actions}</div>}
        </div>
        {onglets}
      </div>
    </section>
  )
}

/** Le fil d'Ariane : des `ElementFil`, séparés par « › ». */
export function FilAriane({ children, label }: { children: ReactNode; /** Nom du fil quand la page en a deux (sinon « Fil d'Ariane »). */ label?: string }) {
  const { t } = useTranslation()
  const elements = Children.toArray(children)
  return (
    <nav aria-label={label ?? t('breadcrumb.label')} className="flex flex-wrap items-center gap-1.5 text-meta text-muted-foreground">
      {elements.map((element, i) => (
        <Fragment key={i}>
          {element}
          {i < elements.length - 1 && (
            <span aria-hidden className="text-input">
              ›
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  )
}

/** L'ancre d'une étape du fil d'Ariane (lien typé : `ElementFil`, liensPage.ts). */
export function AncreFil({ ref, className, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { ref?: Ref<HTMLAnchorElement> }) {
  return (
    <a
      ref={ref}
      {...props}
      className={cn(
        'font-semibold text-muted-foreground no-underline hover:text-primary hover:underline aria-[current=page]:text-foreground aria-[current=page]:hover:text-foreground aria-[current=page]:hover:no-underline',
        className,
      )}
    />
  )
}

/** Les onglets d'une page : une ligne d'`OngletLien`, séparée du titre par un trait. */
export function OngletsPage({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('onglets')} className="mt-1 flex flex-wrap gap-x-[18px] border-t border-border md:gap-x-6">
      {children}
    </nav>
  )
}

/** L'ancre d'un onglet (lien typé : `OngletLien`, liensPage.ts). */
export function AncreOnglet({ ref, className, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { ref?: Ref<HTMLAnchorElement> }) {
  return <a ref={ref} {...props} className={cn(tabTriggerClasses, className)} />
}
