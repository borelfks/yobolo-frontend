import { useCollection } from '@/data'
import { SUJET_SITE_WEB } from '@/shared/hooks/useProposerSiteWeb'
import type { Compte, DemandeAssistance, TypeEcole } from '@/shared/types'

/** Une école (auto-école comprise) ou une entreprise sans site web, avec sa dernière demande « Être contacté ». */
export type LigneSiteWeb = {
  id: string
  nom: string
  /** Le type de l'école, ou « entreprise ». */
  genre: TypeEcole | 'entreprise'
  /** L'e-mail (ou le téléphone) du compte qui la gère, pour la contacter. */
  contact?: string
  logo?: string
  demande?: DemandeAssistance
}

/**
 * Les sites web des écoles et des entreprises, pour l'onglet « Sites web » de
 * l'Assistance : combien en ont un, la liste de celles qui n'en ont pas, et
 * leur demande « Être contacté » (fenêtre « Vous n’avez pas encore de site
 * web ? » : une demande à l'assistance, sujet `SUJET_SITE_WEB`).
 */
export function useSitesWeb() {
  const etablissements = useCollection('etablissements')
  const entreprises = useCollection('entreprises')
  const comptes = useCollection('comptes')
  const demandes = useCollection('demandesAssistance').filter((d) => d.sujet === SUJET_SITE_WEB)

  /** Le premier compte de l'organisation et sa demande la plus récente. */
  const deLOrganisation = (estDeLOrganisation: (c: Compte) => boolean) => {
    const siens = comptes.filter(estDeLOrganisation)
    const ids = new Set(siens.map((c) => c.id))
    return {
      contact: siens[0] ? siens[0].identifiant || siens[0].telephone : undefined,
      demande: demandes.filter((d) => ids.has(d.compteId)).sort((a, b) => b.envoyeeLe.localeCompare(a.envoyeeLe))[0],
    }
  }

  const ecoles = etablissements.map((e) => ({ aUnSite: !!e.siteWeb?.trim(), ligne: { id: e.id, nom: e.nom, genre: e.type, logo: e.logo, ...deLOrganisation((c) => c.ecoleId === e.id) } }))
  const societes = entreprises.map((e) => ({ aUnSite: !!e.siteWeb?.trim(), ligne: { id: e.id, nom: e.nom, genre: 'entreprise' as const, logo: e.logo, ...deLOrganisation((c) => c.entrepriseId === e.id) } }))

  // Celles qui ont demandé d'abord (la demande la plus récente en tête), puis par nom.
  const sansSite: LigneSiteWeb[] = [...ecoles, ...societes]
    .filter((x) => !x.aUnSite)
    .map((x) => x.ligne)
    .sort((a, b) => (b.demande?.envoyeeLe ?? '').localeCompare(a.demande?.envoyeeLe ?? '') || a.nom.localeCompare(b.nom, 'fr'))

  return {
    sansSite,
    ecoles: { total: ecoles.length, sansSite: ecoles.filter((x) => !x.aUnSite).length },
    entreprises: { total: societes.length, sansSite: societes.filter((x) => !x.aUnSite).length },
    demandes: { aTraiter: demandes.filter((d) => d.statut !== 'Traitée').length, traitees: demandes.filter((d) => d.statut === 'Traitée').length },
  }
}
