import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Crosshair } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Label } from '@/shared/shadcn/label'
import type { PositionCarte as Position } from '@/shared/types'
import { auCameroun, positionDepuisTexte } from '@/shared/utils/liens'

/**
 * « Position sur la carte » (Profil › Coordonnées d'une école ou d'une
 * entreprise) : se placer sur la carte, depuis la position de l'appareil (dans
 * les locaux) ou un lien Google Maps (ou des coordonnées) collé. Enregistrée
 * tout de suite (`onEnregistrer`) ; les cartes du profil et de la page publique
 * montrent ce point. Sans position : le quartier. Un seul code pour les deux.
 */
export function PositionCarte({ position, quartier, genre, onEnregistrer }: { position?: Position; quartier: string; genre: 'ecole' | 'entreprise'; onEnregistrer: (p: Position | undefined) => Promise<unknown> }) {
  const { t } = useTranslation('common', { keyPrefix: 'positionCarte' })
  const id = useId()
  const [texte, setTexte] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  const enregistrer = async (position: Position | undefined, message: string) => {
    await onEnregistrer(position)
    setTexte('')
    setErreur(null)
    toast.success(message)
  }
  const placer = async (p: Position | null) => {
    if (!p) return void setErreur(t('illisible'))
    if (!auCameroun(p)) return void setErreur(t('horsCameroun'))
    await enregistrer(p, t(`${genre}.placee`))
  }
  const maPosition = () => {
    if (!('geolocation' in navigator)) return void toast.error(t('geolocalisationIndisponible'))
    setEnCours(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setEnCours(false)
        void placer({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      () => {
        setEnCours(false)
        toast.error(t('geolocalisationRefusee'))
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-md bg-muted p-3.5">
      <b className="text-sm text-foreground">{t('titre')}</b>
      <span className="text-xs font-medium text-muted-foreground">{position ? t(`${genre}.exacte`) : t(`${genre}.quartier`, { quartier })}</span>
      <Button type="button" variant="secondary" size="sm" className="self-start" loading={enCours} onClick={maPosition}>
        <Crosshair aria-hidden />
        {t('maPosition')}
      </Button>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-lien`} className="text-xs">
          {t('lienLabel')}
        </Label>
        <div className="flex gap-2">
          <Input
            id={`${id}-lien`}
            value={texte}
            placeholder={t('lienExemple')}
            aria-invalid={!!erreur || undefined}
            aria-describedby={erreur ? `${id}-erreur` : undefined}
            onChange={(e) => (setTexte(e.target.value), setErreur(null))}
            className="min-w-0 flex-1 bg-card"
          />
          <Button type="button" size="sm" className="h-11" disabled={!texte.trim()} onClick={() => void placer(positionDepuisTexte(texte))}>
            {t('placer')}
          </Button>
        </div>
        {erreur && (
          <p id={`${id}-erreur`} role="alert" className="text-xs font-semibold text-destructive">
            {erreur}
          </p>
        )}
      </div>
      {position && (
        <Button type="button" variant="link" className="self-start" onClick={() => void enregistrer(undefined, t('retiree'))}>
          {t('retirer')}
        </Button>
      )}
    </div>
  )
}
