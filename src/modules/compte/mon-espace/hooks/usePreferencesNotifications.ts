import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import type { SujetNotification } from '@/shared/types'
import { preferenceDe, type CanalNotification } from '@/shared/utils/notifications'

/**
 * Les réglages SMS / e-mail des notifications du compte connecté, par sujet :
 * le choix d'un sujet et sa bascule, enregistrée aussitôt dans `comptes` (un seul
 * code : Paramètres › Préférences et « Mes candidatures »).
 */
export function usePreferencesNotifications() {
  const { t } = useTranslation('espace')
  const { account } = useSession()
  const aUnEmail = !!account?.identifiant.includes('@')
  const preference = (sujet: SujetNotification) => (account ? preferenceDe(account, sujet) : { sms: false, email: false })
  const changer = async (sujet: SujetNotification, canal: CanalNotification, valeur: boolean) => {
    if (!account) return
    const suite = { ...account.preferencesNotifications, [sujet]: { ...preferenceDe(account, sujet), [canal]: valeur } }
    try {
      await data.update('comptes', account.id, { preferencesNotifications: suite })
      toast.success(t('parametres.notifications.enregistrees'), { id: 'preferences-notifications' })
    } catch {
      toast.error(t('parametres.notifications.echec'))
    }
  }
  return { aUnEmail, preference, changer }
}
