import { useState } from 'react'
import { Bell, Menu, Search, X } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { RouteOutlet } from '@/app/routes/RouteOutlet'
import { useTranslation } from 'react-i18next'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { SqueletteContenu } from '@/shared/blocs/Squelettes'
import { MessagePage } from '@/shared/blocs/Etats'
import { ChoixLangue } from '@/shared/blocs/ChoixLangue'
import { MarqueYibolo } from '@/shared/blocs/Marque'
import { useEstMobile, useMenuEnTiroir } from '@/shared/hooks/useEstMobile'
import { Sheet, SheetContent, SheetTitle } from '@/shared/shadcn/sheet'
import { MenuCompte } from './MenuCompte'
import { MenuLateral } from './MenuLateral'
import { useContenusDuSite } from '@/modules/admin/moderation/hooks/useContenusDuSite'

/**
 * Le cadre de l'administration (planche « Vue d'ensemble ») : barre du haut
 * (logo, badge « Admin », recherche, langue, cloche, compte), menu latéral de
 * 240 px dans une carte, contenu à droite. Sous 1024 px (téléphone, tablette),
 * le menu s'ouvre en tiroir (☰) : les tableaux gardent toute la largeur.
 */
export function AdminLayout() {
  const { t } = useTranslation('admin-cadre')
  const moi = useAdministrateur()
  const mobile = useEstMobile()
  const menuEnTiroir = useMenuEnTiroir()
  const [tiroir, setTiroir] = useState(false)
  const aTraiter = useContenusDuSite().signalements.filter((s) => s.statut === 'a-traiter').length
  const { pret } = useSession()
  // Un compte qui n'est pas de l'équipe YIBOLO n'entre pas (on attend la base pour le savoir).
  if (!moi) return pret ? <MessagePage type="acces" /> : <SqueletteContenu className="mx-auto max-w-pro py-6" />

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card shadow-bar">
        <div className="mx-auto flex h-14 max-w-admin items-center gap-1 pr-2 pl-1 md:h-[68px] md:gap-4 md:px-5">
          {menuEnTiroir && (
            <button type="button" onClick={() => setTiroir(true)} aria-label={t('menu.ouvrir')} aria-expanded={tiroir} className="grid size-[42px] flex-none cursor-pointer place-items-center rounded-full text-foreground hover:bg-accent">
              <Menu className="size-[22px]" aria-hidden />
            </button>
          )}
          <Link to="/admin" aria-label={t('marque.accueil')} className="flex flex-none items-center gap-2 text-foreground no-underline">
            <MarqueYibolo
              devise={t('marque.devise')}
              suffixe={<span className="rounded-full bg-warning-soft px-2.5 py-[3px] text-xs font-extrabold text-warning-strong">{t('marque.admin')}</span>}
            />
          </Link>
          {!mobile && (
            <label className="mx-auto flex h-[38px] min-w-0 flex-[0_1_460px] items-center gap-2 rounded-full bg-surface-search px-3.5 text-muted-foreground focus-within:outline-2 focus-within:outline-ring">
              <Search className="size-4 flex-none" aria-hidden />
              <input type="search" aria-label={t('recherche.aria')} placeholder={t('recherche.placeholder')} className="min-w-0 flex-1 border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-subtle-foreground" />
            </label>
          )}
          <div className="ml-auto flex items-center justify-end gap-1.5">
            {!mobile && <ChoixLangue />}
            {mobile && (
              // Sous 360 px (petit téléphone), la place manque : le bouton de recherche est retiré pour que la barre tienne.
              <button type="button" aria-label={t('recherche.ouvrir')} className="grid size-[42px] cursor-pointer place-items-center rounded-full text-foreground hover:bg-accent max-[359px]:hidden">
                <Search className="size-[22px]" aria-hidden />
              </button>
            )}
            <Link to="/admin/signalements/{-$onglet}" params={{}} aria-label={t('notifications', { count: aTraiter })} className="relative grid size-11 place-items-center rounded-full text-foreground hover:bg-accent">
              <Bell className="size-6" aria-hidden />
              {aTraiter > 0 && (
                <span aria-hidden className="absolute top-1 right-[3px] grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-card bg-destructive px-[5px] text-legende font-extrabold text-white">
                  {aTraiter}
                </span>
              )}
            </Link>
            <MenuCompte moi={moi} mobile={mobile} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-admin flex-col gap-2 pb-4 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start md:gap-6 md:px-4 md:pt-6 md:pb-10">
        {menuEnTiroir ? (
          <Sheet open={tiroir} onOpenChange={setTiroir}>
            <SheetContent side="left" className="w-[300px] max-w-[85vw] gap-0 overflow-y-auto p-0 shadow-drawer [&>button:last-child]:hidden">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <SheetTitle className="flex flex-col">
                  <b className="text-ui">{moi.nom}</b>
                  <span className="text-xs font-medium text-muted-foreground">{t(`roles.${moi.role}`)}</span>
                </SheetTitle>
                <button type="button" onClick={() => setTiroir(false)} aria-label={t('menu.fermer')} className="grid size-9 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">
                  <X className="size-[22px]" aria-hidden />
                </button>
              </div>
              <MenuLateral estSuper={moi.estSuper} surClic={() => setTiroir(false)} />
            </SheetContent>
          </Sheet>
        ) : (
          <aside className="sticky top-[92px] overflow-hidden rounded-lg border border-border bg-card">
            <MenuLateral estSuper={moi.estSuper} />
          </aside>
        )}
        <main className="flex min-w-0 flex-col gap-2 md:gap-4">
          <RouteOutlet />
        </main>
      </div>
    </div>
  )
}
