import { useTranslation } from 'react-i18next'
import { moment } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { formaterDate } from '@/shared/utils/dates'

/** Le moment d'une activité, dans la langue choisie : « Aujourd’hui, 09:30 », « Hier, 20:14 » ou « 20 nov. 2026 ». */
export function useMoment() {
  const { t } = useTranslation('admin-utilisateurs')
  return (date: string) => {
    const m = moment(date)
    if (m.jour === 'date') return formaterDate(date.slice(0, 10), 'abregee')
    return m.heure ? t(`quand.${m.jour}Heure`, { heure: m.heure }) : t(`quand.${m.jour}`)
  }
}
