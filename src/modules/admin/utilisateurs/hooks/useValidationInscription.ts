import i18next from 'i18next'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { ajouterAuJournal } from '@/modules/admin/journal'
import type { Compte, Entreprise, Expert } from '@/shared/types'
import { horodatage } from '@/shared/utils/dates'
import { notifier } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/** Ce qu'on valide : une entreprise (elle publie ensuite ses offres) ou un consultant (il est ensuite montré sur le site). */
type Cible = { genre: 'entreprise'; ligne: Entreprise } | { genre: 'consultant'; ligne: Expert }

/**
 * Valider ou refuser une inscription vérifiée par YIBOLO : une entreprise
 * (décision du 2026-12-02) ou un consultant (décision du 2026-12-07). La
 * décision est enregistrée sur la fiche, ses comptes en sont prévenus
 * (cloche), elle est notée au journal de l'équipe (en français, comme les
 * données). Un seul code pour les deux.
 */
export function useValidationInscription() {
  const { t } = useTranslation('admin-utilisateurs')
  const moi = useAdministrateur()
  const decider = async (cible: Cible, valide: boolean, motif = '') => {
    const fr = i18next.getFixedT('fr', 'admin-utilisateurs')
    const { genre, ligne } = cible
    const cle = genre === 'entreprise' ? 'entreprises' : 'consultants'
    const decision = { decideeLe: new Date().toISOString(), decideePar: moi?.nom, motifRefus: valide ? undefined : motif.trim() }
    const sesComptes = (c: Compte) => (genre === 'entreprise' ? c.entrepriseId === ligne.id : c.consultantId === ligne.id)
    try {
      if (genre === 'entreprise') await data.update('entreprises', ligne.id, { statut: valide ? 'Validée' : 'Refusée', ...decision })
      else await data.update('experts', ligne.id, { statut: valide ? 'Validé' : 'Refusé', ...decision })
      for (const c of (await data.list('comptes')).filter(sesComptes))
        await notifier(c.id, {
          type: 'info',
          titre: valide ? fr(`${cle}.notification.valideeTitre`) : fr(`${cle}.notification.refuseeTitre`),
          texte: valide ? fr(`${cle}.notification.valideeTexte`) : fr(`${cle}.notification.refuseeTexte`, { motif: motif.trim() }),
          quand: horodatage(),
          vers: genre === 'entreprise' ? ROUTES.entreprise.root : ROUTES.espaceConsultant.root,
        })
      await ajouterAuJournal({ qui: moi?.nom ?? '', action: valide ? fr(`${cle}.journal.validee`) : fr(`${cle}.journal.refusee`), objet: ligne.nom, ton: valide ? 'green' : 'red' })
      toast.success(valide ? t(`${cle}.validee`, { nom: ligne.nom }) : t(`${cle}.refusee`, { nom: ligne.nom }))
      return true
    } catch (erreur) {
      console.error(erreur)
      toast.error(t('erreurAction'))
      return false
    }
  }
  return { valider: (c: Cible) => decider(c, true), refuser: (c: Cible, motif: string) => decider(c, false, motif) }
}
