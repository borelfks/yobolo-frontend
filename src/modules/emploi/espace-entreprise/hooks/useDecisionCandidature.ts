import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data, useCollection } from '@/data'
import { cloreEntretien } from '@/shared/utils/entretiens'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import type { Candidature, DecisionCandidature } from '@/shared/types'
import { notifier } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/**
 * La décision de l'entreprise sur une candidature (liste des candidatures, page
 * d'un entretien) : retenir, mettre en attente, refuser (motif et message), ou
 * revenir à « Nouvelle ». Le candidat est prévenu d'une décision. Rend `true`
 * quand elle est enregistrée.
 */
export function useDecisionCandidature() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const { t: tc } = useTranslation()
  const { entreprise, offres } = useMonEntreprise()
  const entretiens = useCollection('entretiens')
  return async (c: Candidature, statut: DecisionCandidature, motif?: string, message?: string) => {
    try {
      await data.update('candidatures', c.id, { statut, motif: statut === 'refusee' ? motif : undefined })
      // Une décision clôt l'entretien proposé ou programmé : la candidature n'a qu'un état.
      if (statut !== 'nouvelle') await cloreEntretien(entretiens, c.id)
      // Le candidat est prévenu d'une décision (pas d'un retour à « Nouvelle »), s'il n'a pas coupé les notifications de cette candidature.
      if (c.compteId && statut !== 'nouvelle' && c.notifications !== false) {
        const valeurs = { entreprise: entreprise?.nom ?? '', offre: offres.find((o) => o.id === c.offreId)?.titre ?? '' }
        await notifier(c.compteId, {
          type: 'candidature',
          vers: ROUTES.candidature(c.id),
          titre: t(`notification.${statut}Titre`),
          texte: statut === 'refusee' ? [t('notification.refuseeTexte', valeurs), motif && t('notification.motif', { motif }), message].filter(Boolean).join(' ') : t(`notification.${statut}Texte`, valeurs),
        })
      }
      toast.success(t(statut === 'nouvelle' ? 'remise' : statut, { nom: c.nom }))
      return true
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
      return false
    }
  }
}
