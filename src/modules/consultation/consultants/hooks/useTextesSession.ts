import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import type { SessionFormation } from '@/shared/types'
import { num } from '@/shared/utils/format'
import { inscritsDe, placesRestantes } from '@/shared/utils/formations'

/** Le texte des places d'une session pour un client : « 12 places restantes », « Complet ». */
export function usePlacesTexte() {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation' })
  const inscriptions = useCollection('inscriptionsFormation')
  return (s: SessionFormation) => {
    const restantes = placesRestantes(s, inscriptions)
    return restantes === 0 ? t('complet') : t('restantes', { count: restantes })
  }
}

/** Le texte des places d'une session pour le consultant : « 18 inscrits sur 30 ». */
export function useInscritsTexte() {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation' })
  const inscriptions = useCollection('inscriptionsFormation')
  return (s: SessionFormation) => t('inscritsSur', { n: num(inscritsDe(s, inscriptions).length), places: num(s.places) })
}
