import { useState } from 'react'
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/shared/shadcn/dialog'
import { cn } from '@/shared/utils/cn'

/** Une photo ou une vidéo de la visionneuse. `video` : `src` est le fichier, `poster` l'image d'attente. */
export type MediaVisionneuse = { src: string; alt: string; video?: boolean; poster?: string }

/** Un bouton rond, blanc translucide, posé sur le fond sombre de la visionneuse. */
const ROND = 'grid shrink-0 cursor-pointer place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white'

/**
 * La visionneuse des galeries (fiches d'établissement et d'auto-école), plein
 * écran sur fond sombre : « 3 / 12 » et la croix en haut, la photo ou la vidéo
 * en grand, les flèches de part et d'autre, la bande des vignettes en bas ;
 * clavier (← → Échap). `index` null : fermée. Bâtie sur la fenêtre shadcn
 * (Dialog) : le focus reste dedans.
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
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-foreground/95 p-3 text-white shadow-none sm:max-w-none md:p-6"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') aller(1)
          if (e.key === 'ArrowLeft') aller(-1)
        }}
      >
        <DialogTitle className="sr-only">{media?.alt}</DialogTitle>
        <div className="flex items-center justify-between">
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
              <img src={media.src} alt={media.alt} className="max-h-full max-w-full rounded-lg object-contain" />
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
                  className={cn('relative block size-14 cursor-pointer overflow-hidden rounded-lg border-2 md:size-16', k === i ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100')}
                >
                  {m.video && !m.poster ? <video src={m.src} muted preload="metadata" className="size-full object-cover" /> : <img src={m.poster ?? m.src} alt="" className="size-full object-cover" />}
                  {m.video && (
                    <span className="absolute inset-0 grid place-items-center" aria-hidden>
                      <Play className="size-5 fill-current" />
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
