import { lazy, Suspense, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouterState } from '@tanstack/react-router'
import { MessageCircleQuestion, X } from 'lucide-react'
import { SkeletonList } from '@/shared/blocs/Squelettes'
import { useEstTelephone } from '@/shared/hooks/useEstTelephone'
import { Button } from '@/shared/shadcn/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/shadcn/popover'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/shared/shadcn/sheet'

// Le chat ne se charge qu'à la première ouverture : les cadres restent légers.
const ChatAide = lazy(() => import('@/modules/pages/components/assistance/ChatAide').then((m) => ({ default: m.ChatAide })))

/**
 * La bulle d'aide, en bas à droite des pages publiques, du compte et de
 * l'espace pro, sur toutes les pages (Aide et contact comprise).
 * Elle ouvre le chat au-dessus d'elle (400 px ; tiroir plein écran
 * sur téléphone).
 */
export function BulleAide() {
  const { t } = useTranslation('pages', { keyPrefix: 'bulle' })
  const chemin = useRouterState({ select: (s) => s.location.pathname })
  const telephone = useEstTelephone()
  const [ouverte, setOuverte] = useState(false)
  const titreId = useId()

  const bouton = (
    <Button
      data-imprimer="non"
      aria-label={ouverte ? t('fermer') : t('ouvrir')}
      className="fixed right-4 bottom-4 z-40 size-14 rounded-full p-0 shadow-floating sm:right-6 sm:bottom-6 [body:has([data-pied-formulaire])_&]:bottom-36 lg:[body:has([data-pied-formulaire])_&]:bottom-24 [&_svg]:size-6"
    >
      {ouverte ? <X aria-hidden /> : <MessageCircleQuestion aria-hidden />}
    </Button>
  )
  const contenu = (
    <Suspense fallback={<SkeletonList rows={3} className="p-5" />}>
      <ChatAide chemin={chemin} titreId={titreId} onFermer={() => setOuverte(false)} />
    </Suspense>
  )

  if (telephone)
    return (
      <Sheet open={ouverte} onOpenChange={setOuverte}>
        <SheetTrigger asChild>{bouton}</SheetTrigger>
        <SheetContent side="bottom" showCloseButton={false} aria-describedby={undefined} className="h-[88dvh] gap-0 overflow-hidden rounded-t-lg p-0">
          <SheetTitle className="sr-only">{t('ouvrir')}</SheetTitle>
          {contenu}
        </SheetContent>
      </Sheet>
    )

  return (
    <Popover open={ouverte} onOpenChange={setOuverte}>
      <PopoverTrigger asChild>{bouton}</PopoverTrigger>
      <PopoverContent side="top" align="end" sideOffset={12} aria-labelledby={titreId} className="flex h-[min(600px,calc(100dvh-140px))] w-[400px] flex-col overflow-hidden p-0 shadow-dialog">
        {contenu}
      </PopoverContent>
    </Popover>
  )
}
