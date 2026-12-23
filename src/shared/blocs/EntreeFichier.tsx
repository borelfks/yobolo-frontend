import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Camera, Check, ImageUp, RotateCcw, X } from 'lucide-react'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogTitle } from '@/shared/shadcn/dialog'

/** Le champ accepte-t-il des photos (« image/png », « .jpg »…) ? Sans `accept`, oui. */
const accepteDesPhotos = (accept?: string) => !accept || /image|\.jpe?g|\.png|\.webp|\.heic/i.test(accept)
/** Accepte-t-il aussi autre chose que des photos (PDF, Word…) ? « Choisir un fichier » plutôt que « Choisir une photo ». */
const accepteAutreChose = (accept?: string) => !!accept && accept.split(',').some((a) => !/image|\.jpe?g|\.png|\.webp|\.heic/i.test(a.trim()))
/** Un écran tactile (téléphone, tablette) : la caméra de dos d'abord. */
const ecranTactile = () => window.matchMedia('(pointer: coarse)').matches
/** Le navigateur sait-il ouvrir la caméra dans la page ? */
const cameraPossible = () => !!navigator.mediaDevices?.getUserMedia

/**
 * Le champ de fichier de l'application (demande du 2026-12-23 : « partout où
 * on accepte les photos, donne le choix de prendre la photo ou de la
 * choisir »). Il s'emploie comme `<input type="file">`, avec les mêmes
 * propriétés et le même `onChange`. Quand il accepte des photos, un clic ouvre
 * d'abord « Ajouter une photo » : « Prendre une photo » (la caméra s'ouvre dans
 * l'application, en grand, en plein écran sur téléphone ; sans caméra dans la
 * page, l'appareil photo du téléphone) ou « Choisir une photo » (ou « Choisir
 * un fichier » s'il accepte aussi des documents).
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
  // La caméra dans la page, partout (aussi en vue téléphone sur un ordinateur, qui n'a pas d'appareil photo à ouvrir).
  const prendre = () => {
    setChoix(false)
    if (cameraPossible()) setWebcam(true)
    else appareil.current?.click()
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
            largeur="etroite"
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
              onChoisir={() => {
                setWebcam(false)
                choisir()
              }}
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

/**
 * Prendre une photo avec la caméra (webcam d'un ordinateur, caméra de dos d'un
 * téléphone), sur toute la page comme l'appareil photo d'un téléphone (demande
 * du 2026-12-23) : l'image en direct sur tout l'écran, un gros bouton rond au
 * milieu en bas pour prendre la photo, une croix pour fermer ; puis la photo
 * prise, « Reprendre » ou « Utiliser cette photo ». Sans caméra : un message
 * et « Choisir une photo ».
 */
function PriseWebcam({ onFermer, onPhoto, onChoisir }: { onFermer: () => void; onPhoto: (f: File) => void; onChoisir: () => void }) {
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
      .getUserMedia({ video: { facingMode: ecranTactile() ? 'environment' : 'user' }, audio: false })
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
    <Dialog open onOpenChange={(o) => !o && onFermer()}>
      <DialogContent showCloseButton={false} aria-describedby={undefined} className="inset-0 flex h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-foreground p-0 text-white sm:max-w-none">
        <DialogTitle className="sr-only">{t('photo.prendre')}</DialogTitle>
        {/* L'image sur toute la page ; la vidéo reste sous la photo prise : « Reprendre » la retrouve tout de suite. */}
        <div className="relative min-h-0 flex-1">
          <video ref={video} autoPlay playsInline muted className={prise ? 'hidden' : 'absolute inset-0 size-full object-cover'} />
          {prise && <img src={prise.url} alt={t('photo.apercu')} className="absolute inset-0 size-full object-contain" />}
          {etat === 'indisponible' && (
            <div className="absolute inset-0 grid place-items-center p-6">
              <div className="flex max-w-sm flex-col items-center gap-4 text-center">
                <Camera className="size-10 text-white/70" aria-hidden />
                <p className="text-sm text-white/85">{t('photo.indisponible')}</p>
                <Button onClick={onChoisir}>
                  <ImageUp aria-hidden />
                  {t('photo.choisir')}
                </Button>
              </div>
            </div>
          )}
          <Button variant="ghost" size="icon" aria-label={t('photo.annuler')} onClick={onFermer} className="absolute top-4 right-4 rounded-full bg-black/40 text-white hover:bg-black/60 hover:text-white">
            <X />
          </Button>
          {/* Sur l'image, en bas au milieu, comme l'appareil photo d'un téléphone : le déclencheur ; après la photo, Reprendre et Utiliser cette photo. */}
          {etat !== 'indisponible' && (
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-4 px-4 pt-10 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
              {prise ? (
                <>
                  <Button variant="outline" size="lg" onClick={() => setPrise(null)} className="border-white/60 bg-transparent text-white hover:bg-white/10 hover:text-white">
                    <RotateCcw aria-hidden />
                    {t('photo.reprendre')}
                  </Button>
                  <Button size="lg" onClick={() => onPhoto(prise.fichier)}>
                    <Check aria-hidden />
                    {t('photo.utiliser')}
                  </Button>
                </>
              ) : (
                <Button
                  variant="ghost"
                  disabled={etat !== 'pret'}
                  onClick={declencher}
                  aria-label={t('photo.declencher')}
                  className="size-[72px] rounded-full border-4 border-white p-0 transition-transform hover:bg-white/10 active:scale-95 disabled:bg-transparent disabled:opacity-40 motion-reduce:transition-none"
                >
                  <span aria-hidden className="size-14 rounded-full bg-white" />
                </Button>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
