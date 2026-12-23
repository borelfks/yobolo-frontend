import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { cn } from '@/shared/utils/cn'

/**
 * La fenêtre d'un formulaire court (canevas : « Donner mon avis », « Postuler »,
 * « Ajouter un diplôme / une certification », « Ajouter une expérience ») :
 * 560 px, titre de 20 px, sous-titre, contenu espacé de 20 px, boutons en pied.
 * Elle défile quand son contenu dépasse l'écran. `pleinEcranMobile` : sur
 * téléphone, elle prend toute la page et ses boutons restent collés en bas
 * (une longue fenêtre comme « Postuler », demande du 2026-12-04).
 */
export function Fenetre({ ouverte, onFermer, titre, sousTitre, pied, pleinEcranMobile = false, largeur = 'normale', children }: { ouverte: boolean; onFermer: () => void; titre: string; sousTitre?: string; pied: ReactNode; pleinEcranMobile?: boolean; /** « etroite » : 400 px (un choix court) ; « large » : 760 px (la caméra). */ largeur?: 'etroite' | 'normale' | 'large'; children: ReactNode }) {
  return (
    <Dialog open={ouverte} onOpenChange={(o) => !o && onFermer()}>
      <DialogContent
        className={cn(
          'max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto',
          largeur === 'etroite' ? 'sm:max-w-[400px]' : largeur === 'large' ? 'sm:max-w-[760px]' : 'sm:max-w-[560px]',
          pleinEcranMobile && 'max-sm:inset-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:content-start max-sm:rounded-none max-sm:border-0 max-sm:pb-0',
        )}
      >
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl font-extrabold text-foreground">{titre}</DialogTitle>
          {sousTitre && <DialogDescription>{sousTitre}</DialogDescription>}
        </DialogHeader>
        {children}
        <DialogFooter className={cn('gap-2', pleinEcranMobile && 'max-sm:sticky max-sm:bottom-0 max-sm:-mx-6 max-sm:mt-auto max-sm:border-t max-sm:border-border max-sm:bg-card max-sm:px-6 max-sm:pt-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]')}>{pied}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
