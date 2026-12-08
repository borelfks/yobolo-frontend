import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, FileText, Play } from 'lucide-react'
import { mediasDe } from '@/modules/communaute/accueil/accueilPublier'
import { VisionneuseMedias } from '@/shared/blocs/Visionneuse'
import { Button } from '@/shared/shadcn/button'
import type { MediaPublication, Publication } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { tailleFichier } from '@/shared/utils/fichiers'

/** La place de chaque image d'une mosaïque (1 à 4 images), comme sur yibolo-client. */
const MOSAIQUE: Record<number, string[]> = {
  1: ['col-span-2 row-span-2'],
  2: ['row-span-2', 'row-span-2'],
  3: ['row-span-2', '', ''],
  4: ['', '', '', ''],
}

/** Les images d'une publication en mosaïque : 1 grande, 2 côte à côte, 1 + 2 empilées, ou 2 × 2. */
function Mosaique({ images, onOuvrir, haute }: { images: MediaPublication[]; onOuvrir?: (i: number) => void; haute?: boolean }) {
  const { t } = useTranslation('accueil')
  const places = MOSAIQUE[Math.min(images.length, 4)] ?? MOSAIQUE[4]!
  return (
    <div className={cn('grid grid-cols-2 grid-rows-2 gap-0.5 bg-border', haute ? 'h-72 lg:h-[420px]' : 'h-60 lg:h-[340px]')}>
      {images.slice(0, 4).map((m, i) =>
        onOuvrir ? (
          <button key={i} type="button" onClick={() => onOuvrir(i)} aria-label={t('medias.voirImage', { rang: i + 1, total: images.length })} className={cn('overflow-hidden', places[i])}>
            <img src={m.src} alt="" className="size-full object-cover" />
          </button>
        ) : (
          <img key={i} src={m.src} alt="" className={cn('size-full object-cover', places[i])} />
        ),
      )}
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

/**
 * Les médias d'une publication dans le fil : la mosaïque des images (ou
 * l'affiche de la vidéo, avec ▶), qui ouvre la publication ; le document PDF
 * à ouvrir.
 */
export function MediasDuFil({ publication, vers }: { publication: Publication; vers: string }) {
  const { t } = useTranslation('accueil')
  const medias = mediasDe(publication)
  const images = medias.filter((m) => m.type === 'image')
  const video = medias.find((m) => m.type === 'video')
  const document = medias.find((m) => m.type === 'document')
  return (
    <>
      {document && <DocumentPublication m={document} />}
      {(images.length > 0 || video) && (
        <Lien to={vers} aria-label={t('publication.ouvrir')} className="relative block bg-border">
          {video ? (
            <span className="relative block h-60 bg-foreground lg:h-[340px]">
              {video.affiche && <img src={video.affiche} alt="" className="size-full object-cover opacity-90" />}
              <span aria-hidden className="absolute inset-0 grid place-items-center">
                <span className="grid size-14 place-items-center rounded-full bg-card/90 text-foreground shadow-thumb">
                  <Play className="ml-0.5 size-6 fill-current" />
                </span>
              </span>
            </span>
          ) : (
            <Mosaique images={images} />
          )}
        </Lien>
      )}
    </>
  )
}

/** Les médias sur la page de la publication : la vidéo à lire, la mosaïque qui ouvre la visionneuse, le document. */
export function MediasLus({ publication }: { publication: Publication }) {
  const { t } = useTranslation('accueil')
  const [ouverte, setOuverte] = useState<number | null>(null)
  const medias = mediasDe(publication)
  const images = medias.filter((m) => m.type === 'image')
  const video = medias.find((m) => m.type === 'video')
  const document = medias.find((m) => m.type === 'document')
  return (
    <>
      {video ? (
        <video controls preload="metadata" poster={video.affiche} src={video.src || undefined} className="mt-3 block max-h-[70vh] w-full bg-foreground">
          {t('medias.videoIllisible')}
        </video>
      ) : (
        images.length > 0 && (
          <div className="mt-3">
            <Mosaique images={images} onOuvrir={setOuverte} haute />
          </div>
        )
      )}
      {document && <DocumentPublication m={document} />}
      <VisionneuseMedias medias={images.map((m, i) => ({ src: m.src, alt: t('medias.image', { rang: i + 1 }) }))} index={ouverte} onClose={() => setOuverte(null)} />
    </>
  )
}
