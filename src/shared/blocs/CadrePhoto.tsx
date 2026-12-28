import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Camera, LoaderCircle } from 'lucide-react'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { Button } from '@/shared/shadcn/button'
import { cn } from '@/shared/utils/cn'
import { lireImage, TAILLE_MAX_PHOTO } from '@/shared/utils/fichiers'

/**
 * Un carré en pointillés « Ajouter une photo », avec « Photo facultative »
 * dessous (dossier du candidat, 2026-12-28) ; une fois choisie, la photo et
 * « Changer la photo ». La photo (image de 2 Mo au plus, en data URL) est
 * remise au formulaire par `onChange` : c'est lui qui l'enregistre.
 */
export function CadrePhoto({ photo, onChange, taille = 140, alt }: { photo?: string; onChange: (photo: string) => void; taille?: number; alt: string }) {
  const { t } = useTranslation()
  const champ = useRef<HTMLInputElement>(null)
  const [enCours, setEnCours] = useState(false)
  const choisir = async (fichier?: File) => {
    if (!fichier) return
    if (!fichier.type.startsWith('image/')) return void toast.error(t('cadrePhoto.erreurs.type'))
    if (fichier.size > TAILLE_MAX_PHOTO) return void toast.error(t('cadrePhoto.erreurs.taille'))
    setEnCours(true)
    try {
      onChange(await lireImage(fichier))
    } catch {
      toast.error(t('cadrePhoto.erreurs.lecture'))
    } finally {
      setEnCours(false)
    }
  }
  return (
    <div className="flex shrink-0 flex-col items-center gap-2 self-center sm:self-start">
      <Button
        type="button"
        variant="ghost"
        disabled={enCours}
        onClick={() => champ.current?.click()}
        style={{ width: taille, height: taille }}
        className={cn(
          'grid place-items-center overflow-hidden rounded-lg border-2 border-dashed border-input bg-muted p-0 text-sm font-semibold whitespace-normal text-foreground hover:border-primary hover:bg-muted',
          photo && 'border-solid',
        )}
      >
        {photo ? (
          <img src={photo} alt={alt} className="size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 px-2">
            {enCours ? <LoaderCircle className="size-6 animate-spin motion-reduce:animate-none" aria-hidden /> : <Camera className="size-6" aria-hidden />}
            {t('cadrePhoto.ajouter')}
          </span>
        )}
      </Button>
      {photo ? (
        <Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={() => champ.current?.click()}>
          {t('cadrePhoto.changer')}
        </Button>
      ) : (
        <span className="text-xs font-medium text-muted-foreground">{t('cadrePhoto.facultative')}</span>
      )}
      <EntreeFichier
        ref={champ}
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(ev) => {
          void choisir(ev.target.files?.[0])
          ev.target.value = ''
        }}
      />
    </div>
  )
}
