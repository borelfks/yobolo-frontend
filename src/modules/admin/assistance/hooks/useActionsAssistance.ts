import i18n from 'i18next'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import type { DemandeAssistance } from '@/shared/types'
import { ajouterAuJournal, dateDuJour } from '@/modules/admin/journal'
import { horodatage } from '@/shared/utils/dates'
import { notifier, notifierEcole } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Les actions de l'équipe sur une demande d'assistance : la marquer lue à
 * la première ouverture (sans message), y répondre (« Traitée », la réponse
 * est gardée avec la demande et notée dans l'historique du compte), la
 * rouvrir (de nouveau « Lue »). Chaque action s'inscrit au journal d'activité
 * (en français, comme les données) ; le compteur du menu suit seul.
 */
export function useActionsAssistance() {
  const { t } = useTranslation('admin-assistance')
  const { t: tc } = useTranslation()
  const moi = useAdministrateur()
  const qui = moi?.nom ?? ''

  const executer = async (travail: () => Promise<void>, message: string) => {
    try {
      await travail()
      toast.success(message)
      return true
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
      return false
    }
  }
  const journal = (action: 'lue' | 'repondu' | 'rouvert', d: DemandeAssistance, ton: 'gray' | 'green' | 'blue') => {
    const fr = i18n.getFixedT('fr', 'admin-assistance')
    return ajouterAuJournal({ qui, action: fr(`journal.${action}`), objet: fr('journal.objet', { nom: d.nom || fr('anonyme'), sujet: d.sujet }), ton })
  }

  return {
    /** Première ouverture d'une demande nouvelle : elle devient « Lue par … » et quitte le compteur du menu. */
    marquerLue: async (d: DemandeAssistance) => {
      if (d.statut !== 'Envoyée') return
      try {
        await data.update('demandesAssistance', d.id, { statut: 'En cours', luePar: qui })
        await journal('lue', d, 'gray')
      } catch (e) {
        console.error(e)
      }
    },

    repondre: (d: DemandeAssistance, texte: string) =>
      executer(async () => {
        await data.update('demandesAssistance', d.id, { statut: 'Traitée', reponse: { texte, le: new Date().toISOString(), par: qui } })
        await journal('repondu', d, 'green')
        // L'historique du compte qui a écrit (personne ou établissement), visible sur sa fiche.
        if (d.compteId) {
          const fr = i18n.getFixedT('fr', 'admin-assistance')
          await data.create('historiques', { compteId: d.compteId, icone: 'ok', texte: fr('historique.repondu', { sujet: d.sujet }), detail: fr('historique.detail', { le: dateDuJour(), qui }) }, 'h')
          // La réponse arrive à qui a écrit : dans la cloche de son espace pro (école), sinon dans ses notifications.
          const titre = fr('notification.titre')
          const message = fr('notification.texte', { sujet: d.sujet, reponse: texte.length > 160 ? `${texte.slice(0, 157)}…` : texte })
          const compte = (await data.list('comptes')).find((c) => c.id === d.compteId)
          if (compte?.ecoleId) await notifierEcole(compte.ecoleId, { type: 'assistance', titre, texte: message, date: horodatage() })
          else await notifier(d.compteId, { type: 'message', titre, texte: message, quand: horodatage(), vers: ROUTES.help })
        }
      }, t('toasts.repondu', { contact: d.contact ?? '' })),

    rouvrir: (d: DemandeAssistance) =>
      executer(async () => {
        await data.update('demandesAssistance', d.id, { statut: 'En cours', luePar: qui })
        await journal('rouvert', d, 'blue')
      }, t('toasts.rouvert')),
  }
}
