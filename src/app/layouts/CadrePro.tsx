import { useState, type ComponentType, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Menu, X } from 'lucide-react'
import { RouteOutlet } from '@/app/routes/RouteOutlet'
import { BulleAide } from '@/modules/pages/components/assistance/BulleAide'
import { Button } from '@/shared/shadcn/button'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/shared/shadcn/sheet'
import { Entete } from './Entete'
import { PiedDePage } from './PiedDePage'

/** Le menu d'un espace : `onNavigate` ferme le tiroir (téléphone), `enTete` y pose le bouton « Fermer ». */
export type MenuEspace = ComponentType<{ onNavigate?: () => void; enTete?: ReactNode }>

/**
 * Le cadre d'un espace de gestion (espace pro d'une école, espace entreprise) :
 * la barre du haut, le menu dans une carte de 240 px à gauche, la page à
 * droite, puis le pied de page et la bulle d'aide. Sur téléphone, un bouton
 * (`libelleMenu`, avec la rubrique ouverte) ouvre le menu en tiroir.
 */
export function CadrePro({ Menu: MenuDeLEspace, libelleMenu, rubrique }: { Menu: MenuEspace; libelleMenu: string; rubrique: string }) {
  const { t } = useTranslation('layout')
  const [ouvert, setOuvert] = useState(false)
  return (
    <div className="app-cadre flex min-h-dvh flex-col bg-background">
      <Entete />
      <div className="mx-auto flex w-full max-w-pro flex-1 flex-col gap-2 pb-4 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:px-4 lg:pt-6 lg:pb-10">
        {/* Ordinateur : le menu dans une carte, qui reste visible au défilement. */}
        <div data-imprimer="non" className="sticky top-[84px] hidden overflow-hidden rounded-lg border border-border bg-card lg:block">
          <MenuDeLEspace />
        </div>
        {/* Téléphone : le bouton du menu, puis le tiroir. */}
        <Sheet open={ouvert} onOpenChange={setOuvert}>
          <SheetTrigger asChild>
            <Button
              data-imprimer="non"
              variant="ghost"
              className="h-[52px] w-full justify-start gap-2.5 rounded-none border-b border-border bg-card px-4 text-ui text-foreground hover:bg-card lg:hidden"
            >
              <Menu className="size-[22px]" aria-hidden />
              {/* Sur un petit téléphone (320 px), les deux textes se raccourcissent (« … ») au lieu de sortir de l'écran. */}
              <span className="min-w-0 flex-1 truncate text-left">{libelleMenu}</span>
              <span className="min-w-0 max-w-[55%] truncate text-meta font-semibold text-primary-strong">{rubrique}</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" showCloseButton={false} aria-describedby={undefined} className="w-[300px] max-w-[85vw] gap-0 overflow-y-auto shadow-drawer sm:max-w-[300px]">
            <SheetTitle className="sr-only">{libelleMenu}</SheetTitle>
            <MenuDeLEspace
              onNavigate={() => setOuvert(false)}
              enTete={
                <SheetClose asChild>
                  <Button variant="ghost" size="icon" aria-label={t('nav.closeMenu')}>
                    <X className="size-[22px]" aria-hidden />
                  </Button>
                </SheetClose>
              }
            />
          </SheetContent>
        </Sheet>
        <main className="min-w-0">
          <RouteOutlet />
        </main>
      </div>
      <PiedDePage />
      <BulleAide />
    </div>
  )
}
