import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/shadcn/dialog'
import { cn } from '@/shared/utils/cn'

/**
 * Une fenêtre qui prend tout l'écran pour lire un contenu comme sur le site :
 * barre du haut (titre centré, croix ronde), puis le contenu sur fond gris,
 * centré (`largeur` : une publication 720 px, une offre 880 px, un document 1 040 px). Sert à
 * l'administration (« Voir ») et à l'entreprise (son offre vue par les candidats).
 */
export function FenetrePleinePage({ ouverte, onOpenChange, titre, description, largeur, children }: { ouverte: boolean; onOpenChange: (o: boolean) => void; titre: string; /** Lu par les lecteurs d'écran. */ description: string; largeur: 'publication' | 'offre' | 'document'; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <Dialog open={ouverte} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="inset-0 top-0 left-0 flex h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:max-w-none">
        <header className="relative flex h-16 shrink-0 items-center justify-center border-b border-border bg-card px-16">
          <DialogTitle className="truncate text-xl font-extrabold text-foreground">{titre}</DialogTitle>
          <Button variant="secondary" size="icon" aria-label={t('modal.close')} onClick={() => onOpenChange(false)} className="absolute right-4 size-10 rounded-full sm:right-6">
            <X className="size-5" />
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto bg-background">
          <div className={cn('mx-auto flex w-full flex-col gap-3 pt-4 pb-10 sm:px-4 sm:pt-6', largeur === 'document' ? 'max-w-[1040px]' : largeur === 'offre' ? 'max-w-[880px]' : 'max-w-[720px]')}>
            <DialogDescription className="sr-only">{description}</DialogDescription>
            {children}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
