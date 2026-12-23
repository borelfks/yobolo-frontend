import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Camera, ImageUp, RotateCcw } from 'lucide-react'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Button } from '@/shared/shadcn/button'

/** Le champ accepte-t-il des photos (« image/png », « .jpg »…) ? Sans `accept`, oui. */
const accepteDesPhotos = (accept?: string) => !accept || /image|\.jpe?g|\.png|\.webp|\.heic/i.test(accept)
/** Accepte-t-il aussi autre chose que des photos (PDF, Word…) ? « Choisir un fichier » plutôt que « Choisir une photo ». */
const accepteAutreChose = (accept?: string) => !!accept && accept.split(',').some((a) => !/image|\.jpe?g|\.png|\.webp|\.heic/i.test(a.trim()))
/** Un écran tactile (téléphone, tablette) : son appareil photo s'ouvre directement. */
const ecranTactile = () => window.matchMedia('(pointer: coarse)').matches

/**
 * Le champ de fichier de l'application (demande du 2026-12-23 : « partout où
 * on accepte les photos, donne le choix de prendre la photo ou de la
 * choisir »). Il s'emploie comme `<input type="file">`, avec les mêmes
 * propriétés et le même `onChange`. Quand il accepte des photos, un clic ouvre
 * d'abord « Ajouter une photo » : « Prendre une photo » (sur téléphone,
 * l'appareil photo ; sur ordinateur, la webcam dans la fenêtre) ou « Choisir
 * une photo » (ou « Choisir un fichier » s'il accepte aussi des documents).
 * La photo prise arrive dans le `onChange` comme un fichier choisi.
 */
export function EntreeFichier({ ref, accept, onClick, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  const { t } = useTranslation()
  const champ = useRef<HTMLInputElement | null>(null)
  const appareil = useRef<HTMLInputElement | null>(null)
  // Un clic lancé par « Choisir » passe sans ouvrir la fenêtre.
  const direct = useRef(false)
  const [choix, setChoix] = useState(false)
  const [webcam, setWebcam] = useState(false)
  const photos = accepteDesPhotos(accept)
  const relier = (el: HTMLInputElement | null) => {
    champ.current = el
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }
  // La photo prise devient le fichier du vrai champ : son `onChange` habituel la reçoit.
  const transmettre = (fichier: File) => {
    const el = champ.current
    if (!el) return
    const dt = new DataTransfer()
    dt.items.add(fichier)
    el.files = dt.files
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }
  const choisir = () => {
    setChoix(false)
    direct.current = true
    champ.current?.click()
  }
  const prendre = () => {
    setChoix(false)
    if (ecranTactile()) appareil.current?.click()
    else setWebcam(true)
  }
  return (
    <>
      <input
        {...props}
        ref={relier}
        type="file"
        accept={accept}
        onClick={(e) => {
          if (photos && !direct.current) {
            e.preventDefault()
            setChoix(true)
            return
          }
          direct.current = false
          onClick?.(e)
        }}
      />
      {photos && (
        <>
          <input
            ref={appareil}
            type="file"
            accept="image/*"
            capture="environment"
            tabIndex={-1}
            aria-hidden
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) transmettre(f)
            }}
          />
          <Fenetre
            ouverte={choix}
            onFermer={() => setChoix(false)}
            titre={t('photo.titre')}
            pied={
              <Button variant="secondary" onClick={() => setChoix(false)}>
                {t('photo.annuler')}
              </Button>
            }
          >
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Button variant="outline" className="h-auto flex-col gap-2 rounded-lg py-5" onClick={prendre}>
                <Camera className="size-7 text-primary" aria-hidden />
                {t('photo.prendre')}
              </Button>
              <Button variant="outline" className="h-auto flex-col gap-2 rounded-lg py-5" onClick={choisir}>
                <ImageUp className="size-7 text-primary" aria-hidden />
                {accepteAutreChose(accept) ? t('photo.choisirFichier') : t('photo.choisir')}
              </Button>
            </div>
          </Fenetre>
          {webcam && (
            <PriseWebcam
              onFermer={() => setWebcam(false)}
              onPhoto={(f) => {
                setWebcam(false)
                transmettre(f)
              }}
            />
          )}
        </>
      )}
    </>
  )
}

/** Prendre une photo avec la webcam d'un ordinateur : l'image en direct, « Prendre la photo », puis « Reprendre » ou « Utiliser cette photo ». */
function PriseWebcam({ onFermer, onPhoto }: { onFermer: () => void; onPhoto: (f: File) => void }) {
  const { t } = useTranslation()
  const video = useRef<HTMLVideoElement>(null)
  const flux = useRef<MediaStream | null>(null)
  const [etat, setEtat] = useState<'attente' | 'pret' | 'indisponible'>('attente')
  const [prise, setPrise] = useState<{ url: string; fichier: File } | null>(null)
  useEffect(() => {
    let annule = false
    if (!navigator.mediaDevices?.getUserMedia) {
      setEtat('indisponible')
      return
    }
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((s) => {
        if (annule) return s.getTracks().forEach((p) => p.stop())
        flux.current = s
        if (video.current) video.current.srcObject = s
        setEtat('pret')
      })
      .catch(() => !annule && setEtat('indisponible'))
    return () => {
      annule = true
      flux.current?.getTracks().forEach((p) => p.stop())
    }
  }, [])
  useEffect(() => () => void (prise && URL.revokeObjectURL(prise.url)), [prise])
  const declencher = () => {
    const v = video.current
    if (!v) return
    const toile = document.createElement('canvas')
    toile.width = v.videoWidth
    toile.height = v.videoHeight
    toile.getContext('2d')?.drawImage(v, 0, 0)
    toile.toBlob(
      (b) => {
        if (!b) return
        const fichier = new File([b], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' })
        setPrise({ url: URL.createObjectURL(b), fichier })
      },
      'image/jpeg',
      0.9,
    )
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('photo.prendre')}
      pied={
        prise ? (
          <>
            <Button variant="secondary" onClick={() => setPrise(null)}>
              <RotateCcw aria-hidden />
              {t('photo.reprendre')}
            </Button>
            <Button onClick={() => onPhoto(prise.fichier)}>{t('photo.utiliser')}</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onFermer}>
              {t('photo.annuler')}
            </Button>
            <Button disabled={etat !== 'pret'} onClick={declencher}>
              <Camera aria-hidden />
              {t('photo.declencher')}
            </Button>
          </>
        )
      }
    >
      {etat === 'indisponible' ? (
        <p className="rounded-md bg-muted p-4 text-sm text-muted-foreground">{t('photo.indisponible')}</p>
      ) : (
        <div className="overflow-hidden rounded-md bg-foreground">
          {/* La vidéo reste en place sous la photo prise : « Reprendre » la retrouve tout de suite. */}
          <video ref={video} autoPlay playsInline muted className={prise ? 'hidden' : 'aspect-video w-full object-cover'} />
          {prise && <img src={prise.url} alt={t('photo.apercu')} className="aspect-video w-full object-contain" />}
        </div>
      )}
    </Fenetre>
  )
}
