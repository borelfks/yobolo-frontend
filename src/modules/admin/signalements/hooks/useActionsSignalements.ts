import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/modules/admin/donnees'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { deciderSignalement, ecrireStatut, journaliser, rouvrirSignalement } from '@/modules/admin/moderation/moderationEcritures'
import { journalFr } from '@/modules/admin/moderation/moderationRegles'
import type { Personne } from '@/modules/admin/types'
import type { LigneSignalement } from './useSignalements'
import { jourISO } from '@/shared/utils/dates'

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
        if (l.cible) await ecrireStatut(l.cible, true)
        await deciderSignalement(l.s, 'Masqué', qui)
        const fr = journalFr()
        await journaliser(qui, fr('journal.actions.masque'), fr('journal.avecMotif', { objet: objet(l), motif: l.s.motif.toLowerCase() }), 'gray')
      }, t('toasts.masque')),

    ignorer: (l: LigneSignalement) =>
      executer(async () => {
        await deciderSignalement(l.s, 'Ignoré', qui)
        await journaliser(qui, journalFr()('journal.actions.ignore'), objet(l), 'blue')
      }, t('toasts.ignore')),

    suspendre: (l: LigneSignalement) =>
      executer(async () => {
        const compte = l.compte
        if (!compte) throw new Error(`Auteur introuvable : ${l.s.auteur}`)
        if (compte.table === 'personnes') {
          const patch: Partial<Personne> = { statut: 'Suspendu' }
          await data.update('personnes', compte.id, patch)
        } else {
          await data.put('statutsComptes', { id: compte.id, statut: 'Suspendu', motif: l.s.motif, le: jourISO(new Date()), par: qui })
        }
        await deciderSignalement(l.s, 'Auteur suspendu', qui)
        const fr = journalFr()
        await journaliser(qui, fr('journal.actions.suspension'), fr('journal.avecMotif', { objet: l.s.auteur, motif: l.s.motif.toLowerCase() }), 'red')
      }, t('toasts.suspendu', { auteur: l.s.auteur })),

    revoir: (l: LigneSignalement) =>
      executer(async () => {
        // Rouvrir ne rétablit pas le contenu : une publication masquée par ce signalement le reste.
        if (l.cible?.table === 'publications' && l.contenu && l.contenu.statut !== 'Visible') await ecrireStatut(l.cible, true)
        await rouvrirSignalement(l.s)
        await journaliser(qui, journalFr()('journal.actions.rouvert'), objet(l), 'amber')
      }, t('toasts.rouvert')),
  }
}
