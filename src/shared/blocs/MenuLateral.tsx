import { useState, type ComponentType, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Menu, X } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/shared/shadcn/sheet'
import { LienActif } from '@/shared/ui/LienActif'
import { cn } from '@/shared/utils/cn'

/** Une rubrique d'un menu latéral : son icône, son nom (déjà traduit), un nombre à traiter, ses sous-rubriques. */
export type LienLateral = {
  cle: string
  vers: string
  libelle: string
  icone: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  /** Allumée seulement sur son adresse exacte (le tableau de bord). */
  end?: boolean
  /** Un nombre à traiter, en pastille rouge. */
  compteur?: number
  /** Allumée aussi hors de son adresse : une page qui en fait partie (le dossier du candidat dans « Mon profil »). */
  actif?: boolean
  /** Grisée et non cliquable (une rubrique pas encore ouverte, ex. « Mes formations » de « Mon compte », 2026-12-30). */
  desactive?: boolean
}

/** Ce qu'un menu reçoit : `onNavigate` ferme le tiroir (téléphone), `enTete` y pose le bouton « Fermer ». */
export type ProprietesMenu = { onNavigate?: () => void; enTete?: ReactNode }

/**
 * Les rubriques d'un menu latéral (espaces pro, « Mon compte ») : icône, nom,
 * soulignées à gauche quand elles sont ouvertes.
 * `pied` : une dernière ligne (« Se déconnecter »).
 */
export function NavLaterale({ liens, ariaLabel, onNavigate, pied }: { liens: LienLateral[]; ariaLabel: string; onNavigate?: () => void; pied?: ReactNode }) {
  return (
    <nav aria-label={ariaLabel} className="flex flex-col py-2">
      {liens.map((l) => (
        <div key={l.cle}>
          {l.desactive ? (
            <span aria-disabled="true" className="flex min-h-[42px] w-full cursor-not-allowed items-center gap-2.5 border-l-[3px] border-transparent px-4 py-2 text-sm font-semibold text-muted-foreground opacity-60">
              <l.icone className="size-[18px] shrink-0" aria-hidden />
              <span className="flex-1">{l.libelle}</span>
            </span>
          ) : (
          <LienActif
            to={l.vers}
            end={l.end}
            onClick={onNavigate}
            aria-current={l.actif ? 'page' : undefined}
            className={({ isActive }) =>
              cn(
                'flex min-h-[42px] w-full items-center gap-2.5 border-l-[3px] px-4 py-2 text-sm font-semibold no-underline transition-colors',
                isActive || l.actif ? 'border-primary bg-primary-soft text-primary-strong' : 'border-transparent text-foreground-soft hover:bg-background hover:text-foreground',
              )
            }
          >
            <l.icone className="size-[18px] shrink-0" aria-hidden />
            <span className="flex-1">{l.libelle}</span>
            {l.compteur ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1.5 text-legende font-extrabold text-white">{l.compteur}</span> : null}
          </LienActif>
          )}
        </div>
      ))}
      {pied}
    </nav>
  )
}

/**
 * Le cadre d'une page à menu latéral (espaces pro, « Mon compte ») : sur
 * ordinateur, le menu dans une carte de 240 px qui reste visible au
 * défilement, la page à droite ; sur téléphone, un bouton « ☰ » (`libelleMenu`,
 * avec la rubrique ouverte) ouvre le menu en tiroir, qui se ferme après un choix.
 */
export function CadreLateral({ menu, libelleMenu, rubrique, haut = 'top-[84px]', principal = true, children }: { menu: (p: ProprietesMenu) => ReactNode; libelleMenu: string; rubrique: string; /** La place sous la barre du haut (menu collant). */ haut?: string; /** Faux : la page est déjà dans une zone principale (`main`) de son cadre. */ principal?: boolean; children: ReactNode }) {
  const { t } = useTranslation()
  const [ouvert, setOuvert] = useState(false)
  const Zone = principal ? 'main' : 'div'
  return (
    <div className="mx-auto flex w-full max-w-pro flex-1 flex-col gap-2 pb-4 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:px-4 lg:pt-6 lg:pb-10 print:block">
      {/* Ordinateur : le menu dans une carte, qui reste visible au défilement. */}
      <div data-imprimer="non" className={cn('sticky hidden overflow-hidden rounded-lg border border-border bg-card lg:block', haut)}>
        {menu({})}
      </div>
      {/* Téléphone : le bouton du menu, puis le tiroir. */}
      <Sheet open={ouvert} onOpenChange={setOuvert}>
        <SheetTrigger asChild>
          <Button data-imprimer="non" variant="ghost" className="h-[52px] w-full justify-start gap-2.5 rounded-none border-b border-border bg-card px-4 text-ui text-foreground hover:bg-card lg:hidden">
            <Menu className="size-[22px]" aria-hidden />
            {/* Sur un petit téléphone (320 px), les deux textes se raccourcissent (« … ») au lieu de sortir de l'écran. */}
            <span className="min-w-0 flex-1 truncate text-left">{libelleMenu}</span>
            <span className="min-w-0 max-w-[55%] truncate text-meta font-semibold text-primary-strong">{rubrique}</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" showCloseButton={false} aria-describedby={undefined} className="w-[300px] max-w-[85vw] gap-0 overflow-y-auto shadow-drawer sm:max-w-[300px]">
          <SheetTitle className="sr-only">{libelleMenu}</SheetTitle>
          {menu({
            onNavigate: () => setOuvert(false),
            enTete: (
              <SheetClose asChild>
                <Button variant="ghost" size="icon" aria-label={t('menuLateral.fermer')}>
                  <X className="size-[22px]" aria-hidden />
                </Button>
              </SheetClose>
            ),
          })}
        </SheetContent>
      </Sheet>
      <Zone className="flex min-w-0 flex-col gap-2">{children}</Zone>
    </div>
  )
}
