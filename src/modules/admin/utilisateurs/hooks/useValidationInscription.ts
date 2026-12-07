import i18next from 'i18next'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { ajouterAuJournal } from '@/modules/admin/journal'
import type { Entreprise } from '@/shared/types'
import { horodatage } from '@/shared/utils/dates'
import { notifier } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Valider ou refuser l'inscription d'une entreprise (décision du 2026-12-02 :
 * une entreprise publie ses offres une fois validée par YIBOLO). La décision
 * est enregistrée sur l'entreprise, ses comptes en sont prévenus (cloche),
 * elle est notée au journal de l'équipe (en français, comme les données).
 */
export function useValidationEntreprise() {
  const { t } = useTranslation('admin-utilisateurs')
  const moi = useAdministrateur()
  const decider = async (e: Entreprise, statut: 'Validée' | 'Refusée', motif = '') => {
    const fr = i18next.getFixedT('fr', 'admin-utilisateurs')
    try {
      await data.update('entreprises', e.id, { statut, decideeLe: new Date().toISOString(), decideePar: moi?.nom, motifRefus: statut === 'Refusée' ? motif.trim() : undefined })
      const comptes = (await data.list('comptes')).filter((c) => c.entrepriseId === e.id)
      for (const c of comptes)
        await notifier(c.id, {
          type: 'info',
          titre: statut === 'Validée' ? fr('entreprises.notification.valideeTitre') : fr('entreprises.notification.refuseeTitre'),
          texte: statut === 'Validée' ? fr('entreprises.notification.valideeTexte') : fr('entreprises.notification.refuseeTexte', { motif: motif.trim() }),
          quand: horodatage(),
          vers: ROUTES.entreprise.root,
        })
      await ajouterAuJournal({ qui: moi?.nom ?? '', action: statut === 'Validée' ? fr('entreprises.journal.validee') : fr('entreprises.journal.refusee'), objet: e.nom, ton: statut === 'Validée' ? 'green' : 'red' })
      toast.success(statut === 'Validée' ? t('entreprises.validee', { nom: e.nom }) : t('entreprises.refusee', { nom: e.nom }))
      return true
    } catch (erreur) {
      console.error(erreur)
      toast.error(t('erreurAction'))
      return false
    }
  }
  return { valider: (e: Entreprise) => decider(e, 'Validée'), refuser: (e: Entreprise, motif: string) => decider(e, 'Refusée', motif) }
}
