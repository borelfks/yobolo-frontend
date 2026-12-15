import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import type { SessionFormation } from '@/shared/types'
import { num } from '@/shared/utils/format'
import { fermetureDe, placesPrises, placesRestantes } from '@/shared/utils/formations'

/** Le texte des places d'une session pour un client : « 12 places restantes », « Complet », « Inscriptions fermées ». */
export function usePlacesTexte() {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation' })
  const inscriptions = useCollection('inscriptionsFormation')
  return (s: SessionFormation) => {
    const fermeture = fermetureDe(s, inscriptions)
    return fermeture === 'fermee' ? t('fermee') : fermeture === 'complet' ? t('complet') : t('restantes', { count: placesRestantes(s, inscriptions) })
  }
}

/** Le texte des places d'une session pour le consultant : « 18 places prises sur 30 ». */
export function useInscritsTexte() {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation' })
  const inscriptions = useCollection('inscriptionsFormation')
  return (s: SessionFormation) => t('inscritsSur', { n: num(placesPrises(s, inscriptions)), places: num(s.places) })
}
