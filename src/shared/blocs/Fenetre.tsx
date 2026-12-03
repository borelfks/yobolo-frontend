import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'

/**
 * La fenêtre d'un formulaire court (canevas : « Donner mon avis », « Postuler »,
 * « Ajouter un diplôme / une certification », « Ajouter une expérience ») :
 * 560 px, titre de 20 px, sous-titre, contenu espacé de 20 px, boutons en pied.
 * Elle défile quand son contenu dépasse l'écran.
 */
export function Fenetre({ ouverte, onFermer, titre, sousTitre, pied, children }: { ouverte: boolean; onFermer: () => void; titre: string; sousTitre?: string; pied: ReactNode; children: ReactNode }) {
  return (
    <Dialog open={ouverte} onOpenChange={(o) => !o && onFermer()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-[560px]">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl font-extrabold text-foreground">{titre}</DialogTitle>
          {sousTitre && <DialogDescription>{sousTitre}</DialogDescription>}
        </DialogHeader>
        {children}
        <DialogFooter className="gap-2">{pied}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
