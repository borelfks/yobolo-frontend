import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { deciderSignalement, ecrireStatut, supprimerContenu } from '@/modules/admin/moderation/moderationEcritures'
import { journalFr, type MotifMasquage } from '@/modules/admin/moderation/moderationRegles'
import type { LigneModeration } from './useModeration'
import { ajouterAuJournal } from '@/modules/admin/journal'

/**
 * Les actions de la modération : masquer (avec motif), rétablir, supprimer.
 * Chacune est enregistrée, inscrite au journal d'activité au nom de
 * l'administrateur connecté, puis confirmée par un message.
 */
export function useActionsModeration() {
  const { t } = useTranslation('admin-moderation')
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

  return {
    masquer: (l: LigneModeration, motif: MotifMasquage, traiterSignalements: boolean, message?: string) =>
      executer(async () => {
        const fr = journalFr()
        await ecrireStatut(l.cible, true, motif, qui, message)
        if (traiterSignalements) for (const s of l.aTraiter) await deciderSignalement(s, 'Masqué', qui)
        await ajouterAuJournal({ qui: qui, action: fr('journal.actions.masque'), objet: fr('journal.avecMotif', { objet: l.objet, motif: motif.toLowerCase() }), ton: 'gray' })
      }, t('toasts.masque')),

    retablir: (l: LigneModeration) =>
      executer(async () => {
        await ecrireStatut(l.cible, false)
        await ajouterAuJournal({ qui: qui, action: journalFr()('journal.actions.retabli'), objet: l.objet, ton: 'green' })
      }, t('toasts.retabli')),

    supprimer: (l: LigneModeration) =>
      executer(async () => {
        await supprimerContenu(l.cible)
        // Le contenu n'existe plus : ses signalements en attente sont traités.
        for (const s of l.aTraiter) await deciderSignalement(s, 'Supprimé', qui)
        await ajouterAuJournal({ qui: qui, action: journalFr()('journal.actions.supprime'), objet: l.objet, ton: 'red' })
      }, t('toasts.supprime')),
  }
}
