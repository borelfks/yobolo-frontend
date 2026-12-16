import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import type { SessionFormation } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { num } from '@/shared/utils/format'
import { fermetureDe, joursSession, minutesParJour, placesPrises, placesRestantes } from '@/shared/utils/formations'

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
  return (s: SessionFormation) => t('inscritsSur', { count: placesPrises(s, inscriptions), n: num(placesPrises(s, inscriptions)), places: num(s.places) })
}

/**
 * Les dates d'une session : « 20 déc. 2026 » ou « Du 20 déc. au 21 déc. 2026 (2 jours) »,
 * ses horaires « 09:00 – 16:00 » (« chaque jour » s'il y en a plusieurs), sa durée,
 * et le tout sur une ligne (listes).
 */
export function useDatesSession() {
  const { t } = useTranslation('consultation', { keyPrefix: 'formation' })
  const { duree } = useTextesService()
  type Dates = Pick<SessionFormation, 'quand' | 'fin'>
  const date = (s: Dates) => {
    const jours = joursSession(s)
    return jours > 1 ? t('duAu', { du: formaterDate(s.quand, 'jourMoisSimple'), au: formaterDate(s.fin, 'moyenne'), count: jours }) : formaterDate(s.quand, 'moyenne')
  }
  const horaires = (s: Dates) => t(joursSession(s) > 1 ? 'horairesChaqueJour' : 'horairesJour', { debut: formaterDate(s.quand, 'heure'), fin: formaterDate(s.fin, 'heure') })
  return {
    date,
    horaires,
    /** La durée de chaque journée (« 7 h »). */
    parJour: (s: Dates) => duree(minutesParJour(s)),
    ligne: (s: Dates) => `${date(s)} · ${horaires(s)}`,
  }
}
