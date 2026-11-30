import { useState } from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Dialog, DialogClose, DialogOverlay, DialogPortal, DialogTitle } from '@/shared/shadcn/dialog'
import { cn } from '@/shared/utils/cn'

/** Une photo ou une vidéo de la visionneuse. `video` : `src` est le fichier, `poster` l'image d'attente. */
export type MediaVisionneuse = { src: string; alt: string; video?: boolean; poster?: string }

/** Un bouton rond, blanc translucide, posé sur le fond noir de la visionneuse. */
const ROND = 'flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer'

/**
 * La visionneuse des galeries (fiches d'établissement et d'auto-école), à
 * l'identique de celle d'Autopia : plein écran sur fond noir, « 3 / 12 » et la
 * croix en haut, la photo ou la vidéo en grand, les flèches de part et d'autre,
 * la bande des vignettes en bas ; clavier (← → Échap). `index` null : fermée.
 * Bâtie sur la fenêtre Radix (portail, voile, contenu) : le focus reste dedans.
 */
export function VisionneuseMedias({ medias, index, onClose }: { medias: MediaVisionneuse[]; index: number | null; onClose: () => void }) {
  const { t } = useTranslation()
  const [courant, setCourant] = useState(index ?? 0)
  const [ouvertSur, setOuvertSur] = useState(index)
  // Rouverte sur un autre média : on repart de celui-ci.
  if (index !== ouvertSur) {
    setOuvertSur(index)
    if (index !== null) setCourant(index)
  }
  const n = medias.length
  const i = Math.min(courant, n - 1)
  const media = medias[i]
  const aller = (pas: number) => setCourant((c) => (c + pas + n) % n)
  return (
    <Dialog open={index !== null && n > 0} onOpenChange={(o) => !o && onClose()}>
      <DialogPortal>
        <DialogOverlay className="bg-noir/80" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col p-3 focus:outline-none md:p-6"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') aller(1)
            if (e.key === 'ArrowLeft') aller(-1)
          }}
        >
          <DialogTitle className="sr-only">{media?.alt}</DialogTitle>
          <div className="flex items-center justify-between text-white">
            <span className="text-ui tabular-nums" aria-live="polite">
              {n > 1 && `${i + 1} / ${n}`}
            </span>
            <DialogClose aria-label={t('visionneuse.fermer')} className={cn(ROND, 'size-11')}>
              <X className="size-6" aria-hidden />
            </DialogClose>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center py-3">
            {media &&
              (media.video ? (
                <video key={media.src} src={media.src} poster={media.poster} controls autoPlay className="max-h-full max-w-full rounded-lg" aria-label={media.alt} />
              ) : (
                // L'image occupe toute la place (même les petites photos), sans être coupée.
                <img src={media.src} alt={media.alt} className="size-full rounded-lg object-contain" />
              ))}
            {n > 1 && (
              <>
                <button type="button" onClick={() => aller(-1)} aria-label={t('visionneuse.previous')} className={cn(ROND, 'absolute top-1/2 left-0 size-12 -translate-y-1/2 md:left-2')}>
                  <ChevronLeft className="size-7" aria-hidden />
                </button>
                <button type="button" onClick={() => aller(1)} aria-label={t('visionneuse.next')} className={cn(ROND, 'absolute top-1/2 right-0 size-12 -translate-y-1/2 md:right-2')}>
                  <ChevronRight className="size-7" aria-hidden />
                </button>
              </>
            )}
          </div>
          {n > 1 && (
            <ul className="flex justify-start gap-2 overflow-x-auto [scrollbar-width:none] md:justify-center">
              {medias.map((m, k) => (
                <li key={`${m.src}-${k}`} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setCourant(k)}
                    aria-label={t('visionneuse.afficher', { n: k + 1 })}
                    aria-current={k === i ? 'true' : undefined}
                    className={cn('relative size-14 cursor-pointer overflow-hidden rounded-lg border-2 md:size-16', k === i ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100')}
                  >
                    {m.video && !m.poster ? <video src={m.src} muted preload="metadata" className="size-full object-cover" /> : <img src={m.poster ?? m.src} alt="" className="size-full object-cover" />}
                    {m.video && (
                      <span className="absolute inset-0 flex items-center justify-center text-white" aria-hidden>
                        <Play className="size-5 fill-current" />
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}
