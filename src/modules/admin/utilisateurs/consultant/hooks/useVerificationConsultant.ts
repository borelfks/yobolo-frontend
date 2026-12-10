import i18next from 'i18next'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { ajouterAuJournal } from '@/modules/admin/journal'
import { ecrireStatut } from '@/modules/admin/moderation/moderationEcritures'
import type { Expert } from '@/shared/types'
import { horodatage } from '@/shared/utils/dates'
import { notifier } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/** Ce que l'équipe vérifie d'un consultant inscrit : une expertise (elle paraît ensuite sur sa page) ou un document ajouté après l'inscription. */
type Element = { table: 'expertisesConsultant'; id: string; titre: string } | { table: 'documentsConsultant'; id: string; titre: string }

/**
 * Les décisions de l'équipe sur ce qu'un consultant a ajouté dans son espace
 * (lots 1 et 2 de la Consultation) : valider ou refuser (avec un motif) une
 * expertise ou un document ; masquer ou rétablir un service. Le consultant est
 * prévenu (notification « Consultations ») ; tout est noté au journal.
 */
export function useVerificationConsultant(x: Expert) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'consultant.verification' })
  const moi = useAdministrateur()
  const fr = () => i18next.getFixedT('fr', 'admin-utilisateurs', 'consultant.verification')

  const prevenir = async (titre: string, texte: string, vers: string) => {
    for (const c of (await data.list('comptes')).filter((c) => c.consultantId === x.id)) await notifier(c.id, { type: 'consultation', titre, texte, quand: horodatage(), vers })
  }

  const decider = async (el: Element, valide: boolean, motif = '') => {
    const f = fr()
    const genre = el.table === 'expertisesConsultant' ? 'expertise' : 'document'
    try {
      await data.update(el.table, el.id, { statut: valide ? 'Validée' : 'Refusée', motif: valide ? undefined : motif.trim(), ...(el.table === 'expertisesConsultant' ? { decideeLe: new Date().toISOString() } : {}) })
      await prevenir(
        f(valide ? `${genre}.notifValideeTitre` : `${genre}.notifRefuseeTitre`),
        valide ? f(`${genre}.notifValideeTexte`, { titre: el.titre }) : f(`${genre}.notifRefuseeTexte`, { titre: el.titre, motif: motif.trim() }),
        ROUTES.espaceConsultant.profil(genre === 'expertise' ? 'expertises' : 'documents'),
      )
      await ajouterAuJournal({ qui: moi?.nom ?? '', action: f(valide ? `${genre}.journalValidee` : `${genre}.journalRefusee`), objet: `${x.nom} · ${el.titre}`, ton: valide ? 'green' : 'red' })
      toast.success(t(valide ? `${genre}.validee` : `${genre}.refusee`))
      return true
    } catch (erreur) {
      console.error(erreur)
      toast.error(i18next.t('admin-utilisateurs:erreurAction'))
      return false
    }
  }

  /** Masque (ou rétablit) un service : il n'est plus montré sur le site (table `moderations`, comme la Modération). */
  const masquerService = async (id: string, titre: string, masquer: boolean) => {
    const f = fr()
    try {
      await ecrireStatut({ table: 'servicesConsultant', id }, masquer, masquer ? f('service.motif') : '', moi?.nom ?? '')
      await ajouterAuJournal({ qui: moi?.nom ?? '', action: f(masquer ? 'service.journalMasque' : 'service.journalRetabli'), objet: `${x.nom} · ${titre}`, ton: masquer ? 'red' : 'green' })
      toast.success(t(masquer ? 'service.masque' : 'service.retabli'))
    } catch (erreur) {
      console.error(erreur)
      toast.error(i18next.t('admin-utilisateurs:erreurAction'))
    }
  }

  return { valider: (el: Element) => decider(el, true), refuser: (el: Element, motif: string) => decider(el, false, motif), masquerService }
}
