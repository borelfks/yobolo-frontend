import i18next from 'i18next'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { ajouterAuJournal } from '@/modules/admin/journal'
import type { ProfilPro } from '@/shared/types'
import { notifier } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Valider ou refuser le profil professionnel d'une personne (décisions du
 * 2026-12-03) : validé, ses candidatures portent la mention « Profil vérifié » ;
 * refusé, elle voit le motif et ses documents non vérifiés sont retirés. Validé,
 * ses documents sont vérifiés (verrouillés). Elle en est prévenue (cloche) ; la décision est
 * notée au journal de l'équipe.
 */
export function useValidationProfilPro() {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'profilPro' })
  const moi = useAdministrateur()
  const decider = async (p: ProfilPro, nom: string, statut: 'Validé' | 'Refusé', motif = '') => {
    const fr = i18next.getFixedT('fr', 'admin-utilisateurs', 'profilPro')
    try {
      await data.update('profilsPro', p.id, {
        statut,
        decideeLe: new Date().toISOString(),
        decideePar: moi?.nom,
        motifRefus: statut === 'Refusé' ? motif.trim() : undefined,
        // Validé : chaque document du dossier est vérifié ; il ne se retire ni ne se remplace plus.
        // Refusé : les documents non vérifiés sont retirés du dossier ; la personne les joint de nouveau (demande du 2026-12-28).
        justificatifs: statut === 'Validé' ? (p.justificatifs ?? []).map((j) => ({ ...j, verifie: true })) : (p.justificatifs ?? []).filter((j) => j.verifie),
      })
      await notifier(p.compteId, {
        type: 'profilPro',
        titre: statut === 'Validé' ? fr('notification.valideTitre') : fr('notification.refuseTitre'),
        texte: statut === 'Validé' ? fr('notification.valideTexte') : fr('notification.refuseTexte', { motif: motif.trim() }),
        vers: ROUTES.profilPro('soumis'),
      })
      await ajouterAuJournal({ qui: moi?.nom ?? '', action: statut === 'Validé' ? fr('journal.valide') : fr('journal.refuse'), objet: nom, ton: statut === 'Validé' ? 'green' : 'red' })
      toast.success(statut === 'Validé' ? t('valide', { nom }) : t('refuse', { nom }))
      return true
    } catch (erreur) {
      console.error(erreur)
      toast.error(t('erreur'))
      return false
    }
  }
  return { valider: (p: ProfilPro, nom: string) => decider(p, nom, 'Validé'), refuser: (p: ProfilPro, nom: string, motif: string) => decider(p, nom, 'Refusé', motif) }
}
