import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, FileText, Play } from 'lucide-react'
import { VisionneuseMedias } from '@/shared/blocs/Visionneuse'
import { Button } from '@/shared/shadcn/button'
import type { MediaPublication, Publication } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { tailleFichier } from '@/shared/utils/fichiers'
import { mediasDe } from '@/shared/utils/publications'

/** La place de chaque case d'une mosaïque (1 à 4 cases), comme sur Facebook. */
const MOSAIQUE: Record<number, string[]> = {
  1: ['col-span-2 row-span-2'],
  2: ['row-span-2', 'row-span-2'],
  3: ['row-span-2', '', ''],
  4: ['', '', '', ''],
}

/** Une case : la photo, ou la vidéo (son affiche ou sa première image) avec ▶. */
function Case({ m, sansLecture }: { m: MediaPublication; /** La case porte « +3 » : pas de ▶ par-dessus. */ sansLecture?: boolean }) {
  if (m.type === 'image') return <img src={m.src} alt="" className="size-full object-cover" />
  return (
    <span className="relative block size-full bg-foreground">
      {m.affiche ? <img src={m.affiche} alt="" className="size-full object-cover opacity-90" /> : <video src={m.src || undefined} muted preload="metadata" className="size-full object-cover" aria-hidden />}
      <span aria-hidden className={cn('absolute inset-0 grid place-items-center', sansLecture && 'hidden')}>
        <span className="grid size-14 place-items-center rounded-full bg-card/90 text-foreground shadow-thumb">
          <Play className="ml-0.5 size-6 fill-current" />
        </span>
      </span>
    </span>
  )
}

/**
 * Les photos et les vidéos d'une publication en mosaïque : 1 grande, 2 côte à
 * côte, 1 + 2 empilées, ou 2 × 2 ; au-delà de 4, la dernière case dit « +3 ».
 */
function Mosaique({ visuels, onOuvrir, haute }: { visuels: MediaPublication[]; onOuvrir?: (i: number) => void; haute?: boolean }) {
  const { t } = useTranslation('accueil')
  const montres = visuels.slice(0, 4)
  const places = MOSAIQUE[montres.length] ?? MOSAIQUE[4]!
  const reste = visuels.length - montres.length
  return (
    <div className={cn('grid grid-cols-2 grid-rows-2 gap-0.5 bg-border', haute ? 'h-72 lg:h-[420px]' : 'h-60 lg:h-[340px]')}>
      {montres.map((m, i) => {
        const plus = reste > 0 && i === montres.length - 1 && (
          <span aria-hidden className="absolute inset-0 grid place-items-center bg-foreground/55 text-titre font-extrabold text-card">
            +{reste}
          </span>
        )
        return onOuvrir ? (
          <button key={i} type="button" onClick={() => onOuvrir(i)} aria-label={t(m.type === 'video' ? 'medias.voirVideo' : 'medias.voirImage', { rang: i + 1, total: visuels.length })} className={cn('relative overflow-hidden', places[i])}>
            <Case m={m} sansLecture={!!plus} />
            {plus}
          </button>
        ) : (
          <span key={i} className={cn('relative overflow-hidden', places[i])}>
            <Case m={m} sansLecture={!!plus} />
            {plus}
          </span>
        )
      })}
    </div>
  )
}

/** Le document PDF d'une publication : son nom, sa taille, « Ouvrir ». */
function DocumentPublication({ m }: { m: MediaPublication }) {
  const { t } = useTranslation('accueil')
  return (
    <div className="mx-4 my-2.5 flex items-center gap-3 rounded-lg border border-border bg-muted px-3.5 py-3">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-md bg-destructive-soft text-destructive">
        <FileText className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <b className="truncate text-sm text-foreground">{m.nom}</b>
        <span className="text-xs text-muted-foreground">{[t('medias.pdf'), m.taille && tailleFichier(m.taille)].filter(Boolean).join(' · ')}</span>
      </span>
      <Button asChild variant="outline" size="sm">
        <a href={m.src || undefined} download={m.nom}>
          <Download aria-hidden />
          {t('medias.ouvrir')}
        </a>
      </Button>
    </div>
  )
}

/** Les photos et vidéos d'une publication (sans le document). */
const visuelsDe = (p: Publication) => mediasDe(p).filter((m) => m.type !== 'document')

/** Les médias d'une publication dans le fil : la mosaïque, qui ouvre la publication ; le document PDF à ouvrir. */
export function MediasDuFil({ publication, vers }: { publication: Publication; vers: string }) {
  const { t } = useTranslation('accueil')
  const visuels = visuelsDe(publication)
  const document = mediasDe(publication).find((m) => m.type === 'document')
  return (
    <>
      {document && <DocumentPublication m={document} />}
      {visuels.length > 0 && (
        <Lien to={vers} aria-label={t('publication.ouvrir')} className="relative block bg-border">
          <Mosaique visuels={visuels} />
        </Lien>
      )}
    </>
  )
}

/** Les médias sur la page de la publication : la mosaïque ouvre la visionneuse (photos et vidéos à lire) ; le document. */
export function MediasLus({ publication }: { publication: Publication }) {
  const { t } = useTranslation('accueil')
  const [ouverte, setOuverte] = useState<number | null>(null)
  const visuels = visuelsDe(publication)
  const document = mediasDe(publication).find((m) => m.type === 'document')
  return (
    <>
      {visuels.length > 0 && (
        <div className="mt-3">
          <Mosaique visuels={visuels} onOuvrir={setOuverte} haute />
        </div>
      )}
      {document && <DocumentPublication m={document} />}
      <VisionneuseMedias
        medias={visuels.map((m, i) => (m.type === 'video' ? { src: m.src, alt: t('medias.video', { rang: i + 1 }), video: true, poster: m.affiche } : { src: m.src, alt: t('medias.image', { rang: i + 1 }) }))}
        index={ouverte}
        onClose={() => setOuverte(null)}
      />
    </>
  )
}
