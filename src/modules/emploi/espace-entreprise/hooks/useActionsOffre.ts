import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import type { Offre } from '@/shared/types'
import { etatOffre } from '@/shared/utils/emploi'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'

/**
 * Les actions de l'entreprise sur une de ses offres, communes à « Gérer les
 * offres » et à la page de l'offre : la fermer ou la rouvrir (pas après sa
 * date limite), la supprimer avec ses candidatures.
 */
export function useActionsOffre() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'offres' })
  const { t: tc } = useTranslation()
  const { candidatures, aujourdhui } = useMonEntreprise()
  const essayer = async (faire: () => Promise<unknown>, message: string) => {
    try {
      await faire()
      toast.success(message)
      return true
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
      return false
    }
  }
  const basculer = (o: Offre) => {
    if (o.fermee && etatOffre({ ...o, fermee: false }, aujourdhui) === 'fermee') return void toast.warning(t('rouvrirDateLimite'))
    void essayer(() => data.update('offres', o.id, { fermee: !o.fermee }), o.fermee ? t('rouverte', { offre: o.titre }) : t('fermee', { offre: o.titre }))
  }
  const supprimer = (o: Offre) =>
    essayer(async () => {
      for (const c of candidatures.filter((c) => c.offreId === o.id)) await data.remove('candidatures', c.id)
      await data.remove('offres', o.id)
    }, t('supprimee', { offre: o.titre }))
  return { basculer, supprimer }
}
