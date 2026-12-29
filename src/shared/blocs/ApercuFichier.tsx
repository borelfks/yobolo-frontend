import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, Download, Eye, FileText } from 'lucide-react'
import { FenetrePleinePage } from '@/shared/blocs/FenetrePleinePage'
import { LecteurPdf } from '@/shared/blocs/LecteurPdf'
import { Button } from '@/shared/shadcn/button'
import { Skeleton } from '@/shared/shadcn/skeleton'
import { cn } from '@/shared/utils/cn'
import { telecharger } from '@/shared/utils/fichiers'

/** Un fichier à montrer : enregistré (`dataUrl`, table `fichiers`) ou choisi et pas encore envoyé (`fichier`). */
export type FichierAVoir = { nom: string; type?: string; dataUrl?: string; fichier?: File }

/** Le genre d'un fichier, d'après son type, son adresse ou son extension. */
const genreDe = (f: FichierAVoir) => {
  const type = f.type || f.fichier?.type || f.dataUrl?.slice(5, f.dataUrl.indexOf(';')) || ''
  if (type.startsWith('image/') || /\.(jpe?g|png|webp|gif)$/i.test(f.nom)) return 'image'
  if (type === 'application/pdf' || /\.pdf$/i.test(f.nom)) return 'pdf'
  return 'autre'
}

/**
 * Un ou plusieurs documents montrés dans YIBOLO, en pleine page, sans les
 * télécharger (demande du 2026-12-28) : un PDF lu page par page (`LecteurPdf`,
 * le même rendu sur téléphone), une image en grand (un clic l'agrandit) ;
 * plusieurs documents : « 2 / 4 » et les flèches (clavier ← →). « Télécharger »
 * reste en bas. `fichier` : un seul document ; `fichiers` et `index` : une liste
 * ouverte sur l'un d'eux (`index` null : fermée). Un seul code pour le site et l'admin.
 */
export function ApercuFichier({ fichier, fichiers, index, onFermer }: { fichier?: FichierAVoir | null; fichiers?: FichierAVoir[]; index?: number | null; onFermer: () => void }) {
  const { t } = useTranslation()
  const liste = fichiers ?? (fichier ? [fichier] : [])
  const ouverte = fichiers ? index != null : !!fichier
  const [courant, setCourant] = useState(index ?? 0)
  const [ouvertSur, setOuvertSur] = useState(index)
  // Rouverte sur un autre document : on repart de celui-ci.
  if (index !== ouvertSur) {
    setOuvertSur(index)
    if (index != null) setCourant(index)
  }
  const n = liste.length
  const actuel = ouverte && n ? liste[Math.min(courant, n - 1)] : undefined
  const aller = (pas: number) => setCourant((c) => (c + pas + n) % n)

  // Le contenu du document : le fichier choisi, ou celui de la base (data URL) lu en Blob.
  const choisi = actuel?.fichier
  const enregistre = actuel?.dataUrl
  const [donnees, setDonnees] = useState<{ source: string | File; blob: Blob; adresse: string }>()
  useEffect(() => {
    if (!choisi && !enregistre) return
    let actif = true
    let adresse: string | undefined
    void Promise.resolve(choisi ?? fetch(enregistre ?? '').then((r) => r.blob())).then((blob) => {
      if (!actif) return
      adresse = URL.createObjectURL(blob)
      setDonnees({ source: choisi ?? enregistre ?? '', blob, adresse })
    })
    return () => {
      actif = false
      if (adresse) URL.revokeObjectURL(adresse)
    }
  }, [choisi, enregistre])
  const pret = donnees && donnees.source === (choisi ?? enregistre) ? donnees : undefined
  const genre = actuel ? genreDe(actuel) : 'autre'
  const [agrandie, setAgrandie] = useState(false)

  return (
    <FenetrePleinePage ouverte={ouverte} onOpenChange={(o) => !o && onFermer()} titre={actuel?.nom ?? ''} description={t('apercuFichier.description')} largeur="document">
      <div
        className="flex flex-col gap-3 outline-none"
        onKeyDown={(e) => {
          if (n < 2) return
          if (e.key === 'ArrowRight') aller(1)
          if (e.key === 'ArrowLeft') aller(-1)
        }}
      >
        {n > 1 && (
          <div className="flex items-center justify-center gap-3 px-4 sm:px-0">
            <Button variant="outline" size="icon" className="size-10 rounded-full" onClick={() => aller(-1)} aria-label={t('apercuFichier.precedent')}>
              <ChevronLeft aria-hidden />
            </Button>
            <span className="min-w-14 text-center text-ui font-bold text-foreground tabular-nums" aria-live="polite">
              {Math.min(courant, n - 1) + 1} / {n}
            </span>
            <Button variant="outline" size="icon" className="size-10 rounded-full" onClick={() => aller(1)} aria-label={t('apercuFichier.suivant')}>
              <ChevronRight aria-hidden />
            </Button>
          </div>
        )}
        {genre === 'pdf' && (pret ? <LecteurPdf key={pret.adresse} donnees={pret.blob} nom={actuel?.nom ?? ''} /> : <Skeleton className="aspect-[1/1.414] w-full rounded-md" />)}
        {genre === 'image' &&
          (pret ? (
            // Un clic agrandit l'image à sa taille réelle (la page défile) ; un autre l'ajuste à l'écran.
            <div className={cn('rounded-lg bg-card', agrandie && 'overflow-auto')}>
              <button type="button" onClick={() => setAgrandie(!agrandie)} aria-label={agrandie ? t('apercuFichier.reduire') : t('apercuFichier.agrandir')} className={cn('block w-full', agrandie ? 'cursor-zoom-out' : 'cursor-zoom-in')}>
                <img src={pret.adresse} alt={actuel?.nom ?? ''} className={cn('mx-auto', agrandie ? 'max-w-none' : 'max-h-[75vh] w-auto max-w-full object-contain')} />
              </button>
            </div>
          ) : (
            <Skeleton className="h-[60vh] w-full rounded-lg" />
          ))}
        {genre === 'autre' && (
          <p className="flex items-center gap-3 rounded-lg border border-border bg-card p-5 text-sm text-foreground-soft">
            <FileText className="size-6 shrink-0 text-primary" aria-hidden />
            {t('apercuFichier.impossible')}
          </p>
        )}
        {actuel && (
          <Button variant="outline" className="self-center" onClick={() => telecharger(pret?.adresse ?? actuel.dataUrl ?? '', actuel.nom)} disabled={!pret && !actuel.dataUrl}>
            <Download aria-hidden />
            {t('apercuFichier.telecharger')}
          </Button>
        )}
      </div>
    </FenetrePleinePage>
  )
}

/** Un bouton qui ouvre un fichier dans l'application (`ApercuFichier`) ; son contenu : `children`, sinon l'œil et « Voir ». */
export function BoutonVoirFichier({ fichier, children, variant = 'outline', size = 'sm', className }: { fichier: FichierAVoir; children?: ReactNode; variant?: ComponentProps<typeof Button>['variant']; size?: ComponentProps<typeof Button>['size']; className?: string }) {
  const { t } = useTranslation()
  const [ouvert, setOuvert] = useState(false)
  return (
    <>
      <Button type="button" variant={variant} size={size} className={className} onClick={() => setOuvert(true)}>
        {children ?? (
          <>
            <Eye aria-hidden />
            {t('apercuFichier.voir')}
          </>
        )}
      </Button>
      <ApercuFichier fichier={ouvert ? fichier : null} onFermer={() => setOuvert(false)} />
    </>
  )
}
