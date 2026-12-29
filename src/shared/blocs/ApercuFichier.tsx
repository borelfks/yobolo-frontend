import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Eye, FileText } from 'lucide-react'
import { FenetrePleinePage } from '@/shared/blocs/FenetrePleinePage'
import { Button } from '@/shared/shadcn/button'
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
 * Un PDF ou une image montré dans l'application, en pleine page, sans le
 * télécharger (demande du 2026-12-28) ; « Télécharger » reste en bas. Un autre
 * format : seulement « Télécharger ». Un seul code pour le site et l'admin.
 */
export function ApercuFichier({ fichier, onFermer }: { fichier: FichierAVoir | null; onFermer: () => void }) {
  const { t } = useTranslation()
  const [adresse, setAdresse] = useState<string>()
  // Une adresse locale (blob) : le navigateur affiche ainsi un PDF dans la page.
  // Les valeurs simples de la source : l'effet ne repart que si le fichier change vraiment.
  const choisi = fichier?.fichier
  const enregistre = fichier?.dataUrl
  useEffect(() => {
    if (!choisi && !enregistre) return
    let locale: string | undefined
    let actif = true
    void Promise.resolve(choisi ?? (enregistre ? fetch(enregistre).then((r) => r.blob()) : undefined)).then((b) => {
      if (!b || !actif) return
      locale = URL.createObjectURL(b)
      setAdresse(locale)
    })
    return () => {
      actif = false
      if (locale) URL.revokeObjectURL(locale)
      setAdresse(undefined)
    }
  }, [choisi, enregistre])
  const genre = fichier ? genreDe(fichier) : 'autre'
  return (
    <FenetrePleinePage ouverte={!!fichier} onOpenChange={(o) => !o && onFermer()} titre={fichier?.nom ?? ''} description={t('apercuFichier.description')} largeur="document">
      {adresse && genre === 'image' && <img src={adresse} alt={fichier?.nom ?? ''} className="mx-auto max-h-[75vh] w-auto max-w-full rounded-lg bg-card object-contain" />}
      {adresse && genre === 'pdf' && <iframe src={adresse} title={fichier?.nom ?? ''} className="h-[75vh] w-full rounded-lg border border-border bg-card" />}
      {genre === 'autre' && (
        <p className="flex items-center gap-3 rounded-lg border border-border bg-card p-5 text-sm text-foreground-soft">
          <FileText className="size-6 shrink-0 text-primary" aria-hidden />
          {t('apercuFichier.impossible')}
        </p>
      )}
      {fichier && (
        <Button variant="outline" className="self-center" onClick={() => telecharger(adresse ?? fichier.dataUrl ?? '', fichier.nom)} disabled={!adresse && !fichier.dataUrl}>
          <Download aria-hidden />
          {t('apercuFichier.telecharger')}
        </Button>
      )}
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
