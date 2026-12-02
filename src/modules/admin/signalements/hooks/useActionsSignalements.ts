import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { deciderSignalement, ecrireStatut, rouvrirSignalement } from '@/modules/admin/moderation/moderationEcritures'
import { journalFr } from '@/modules/admin/moderation/moderationRegles'
import type { LigneSignalement } from './useSignalements'
import { jourISO } from '@/shared/utils/dates'
import { ajouterAuJournal } from '@/modules/admin/journal'

/**
 * Traiter un signalement : masquer le contenu, ignorer, suspendre l'auteur, ou
 * revoir une décision. Le signalement passe dans « Traités » (ou y revient)
 * avec la décision et l'administrateur connecté ; l'action est inscrite au
 * journal d'activité. Le compteur du menu et de la cloche suit seul.
 */
export function useActionsSignalements() {
  const { t } = useTranslation('admin-signalements')
  const { t: tc } = useTranslation()
  const moi = useAdministrateur()
  const qui = moi?.nom ?? ''
  const objet = (l: LigneSignalement) => `${l.s.type} ${l.s.contenu}`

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
    masquer: (l: LigneSignalement) =>
      executer(async () => {
        if (l.cible) await ecrireStatut(l.cible, true, l.s.motif, qui)
        await deciderSignalement(l.s, 'Masqué', qui)
        const fr = journalFr()
        await ajouterAuJournal({ qui: qui, action: fr('journal.actions.masque'), objet: fr('journal.avecMotif', { objet: objet(l), motif: l.s.motif.toLowerCase() }), ton: 'gray' })
      }, t('toasts.masque')),

    ignorer: (l: LigneSignalement) =>
      executer(async () => {
        await deciderSignalement(l.s, 'Ignoré', qui)
        await ajouterAuJournal({ qui: qui, action: journalFr()('journal.actions.ignore'), objet: objet(l), ton: 'blue' })
      }, t('toasts.ignore')),

    suspendre: (l: LigneSignalement) =>
      executer(async () => {
        const compte = l.compte
        if (!compte) throw new Error(`Auteur introuvable : ${l.s.auteur}`)
        await data.put('statutsComptes', { id: compte.id, statut: 'Suspendu', motif: l.s.motif, le: jourISO(new Date()), par: qui })
        await deciderSignalement(l.s, 'Auteur suspendu', qui)
        const fr = journalFr()
        await ajouterAuJournal({ qui: qui, action: fr('journal.actions.suspension'), objet: fr('journal.avecMotif', { objet: l.s.auteur, motif: l.s.motif.toLowerCase() }), ton: 'red' })
      }, t('toasts.suspendu', { auteur: l.s.auteur })),

    revoir: (l: LigneSignalement) =>
      executer(async () => {
        // Rouvrir ne rétablit pas le contenu : une publication masquée par ce signalement le reste.
        if (l.cible?.table === 'publications' && l.contenu && l.contenu.statut !== 'Visible') await ecrireStatut(l.cible, true)
        await rouvrirSignalement(l.s)
        await ajouterAuJournal({ qui: qui, action: journalFr()('journal.actions.rouvert'), objet: objet(l), ton: 'amber' })
      }, t('toasts.rouvert')),
  }
}
