import { useTranslation } from 'react-i18next'
import { Clock, OctagonX } from 'lucide-react'
import { Encadre } from '@/shared/blocs/Formulaire'
import type { Entreprise } from '@/shared/types'

/**
 * Le statut de l'entreprise tant qu'elle n'est pas validée par YIBOLO :
 * « en cours de vérification » (elle ne publie pas encore) ou « refusée »
 * avec le motif. Rien une fois validée.
 */
export function BandeauValidation({ entreprise }: { entreprise: Entreprise }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'validation' })
  if (entreprise.statut === 'Validée') return null
  const refusee = entreprise.statut === 'Refusée'
  return (
    <Encadre ton={refusee ? 'erreur' : 'info'} icone={refusee ? OctagonX : Clock} className="max-lg:mx-4">
      <b className="block text-ui">{refusee ? t('refuseeTitre') : t('attenteTitre')}</b>
      {refusee ? t('refuseeTexte', { motif: entreprise.motifRefus ?? '—' }) : t('attenteTexte')}
    </Encadre>
  )
}
