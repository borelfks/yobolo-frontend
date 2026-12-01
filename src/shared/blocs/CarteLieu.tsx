import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/utils/cn'
import { carteIntegree, lienCarte } from '@/shared/utils/liens'

/**
 * Une vraie carte Google Maps du quartier d'un lieu (au Cameroun), dans la
 * page : sans clé ni bibliothèque. Google ne connaît pas les adresses
 * détaillées (« immeuble Vision Confort, 3e étage ») ; il trouve bien
 * « Quartier Bastos, Yaoundé ». `lieu` : ce que lit un lecteur d'écran
 * (« IPC, Bastos, Yaoundé ») ; `lien` : « Ouvrir dans Google Maps » dessous.
 */
export function CarteLieu({ quartier, ville, lieu, lien = true, className }: { quartier: string; ville: string; lieu: string; lien?: boolean; className?: string }) {
  const parties = [`Quartier ${quartier}`, ville]
  const { t } = useTranslation('common')
  return (
    <div className="flex flex-col gap-2">
      <iframe
        title={t('carte.titre', { lieu })}
        src={carteIntegree(...parties)}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className={cn('h-[220px] w-full rounded-md border border-border bg-muted', className)}
      />
      {lien && (
        <a className="self-start text-sm font-bold text-primary no-underline hover:underline" href={lienCarte(...parties)} target="_blank" rel="noreferrer">
          {t('carte.ouvrir')}
        </a>
      )}
    </div>
  )
}
