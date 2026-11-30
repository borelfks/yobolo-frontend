import { lazy, Suspense, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouterState } from '@tanstack/react-router'
import { MessageCircleQuestion, X } from 'lucide-react'
import { useNonLusAide } from '@/modules/pages/hooks/useConversationAide'
import { SkeletonList } from '@/shared/blocs/Squelettes'
import { useEstTelephone } from '@/shared/hooks/useEstTelephone'
import { Button } from '@/shared/shadcn/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/shadcn/popover'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/shared/shadcn/sheet'
import { ROUTES } from '@/shared/utils/routes'

// Le chat ne se charge qu'à la première ouverture : les cadres restent légers.
const ChatAide = lazy(() => import('@/modules/pages/components/assistance/ChatAide').then((m) => ({ default: m.ChatAide })))

/**
 * La bulle d'aide, en bas à droite des pages publiques, du compte et de
 * l'espace pro (pas sur la page « Aide et contact », qui fait la même chose).
 * Une pastille rouge compte les réponses de l'équipe pas encore lues, comme la
 * cloche. Elle ouvre le chat au-dessus d'elle (400 px ; tiroir plein écran
 * sur téléphone).
 */
export function BulleAide() {
  const { t } = useTranslation('pages', { keyPrefix: 'bulle' })
  const chemin = useRouterState({ select: (s) => s.location.pathname })
  const telephone = useEstTelephone()
  const nonLus = useNonLusAide()
  const [ouverte, setOuverte] = useState(false)
  const titreId = useId()
  if (chemin === ROUTES.help) return null

  const bouton = (
    <Button
      aria-label={ouverte ? t('fermer') : nonLus ? t('ouvrirNonLus', { count: nonLus }) : t('ouvrir')}
      className="fixed right-4 bottom-4 z-40 size-14 rounded-full p-0 shadow-floating sm:right-6 sm:bottom-6 [&_svg]:size-6"
    >
      {ouverte ? <X aria-hidden /> : <MessageCircleQuestion aria-hidden />}
      {!ouverte && nonLus > 0 && (
        <span aria-hidden className="absolute -top-1 -right-1 grid h-[22px] min-w-[22px] place-items-center rounded-full border-2 border-card bg-destructive px-1 text-legende font-extrabold text-white">
          {nonLus}
        </span>
      )}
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
