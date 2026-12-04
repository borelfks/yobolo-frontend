import { useCollection } from '@/data'
import { SUJET_SITE_WEB } from '@/shared/hooks/useProposerSiteWeb'

/**
 * La carte « Sans site web » des listes Utilisateurs (Écoles, Entreprises) :
 * parmi les écoles ou entreprises montrées (`ids`), combien n'ont pas de site
 * web, et combien d'entre elles ont demandé à YIBOLO de le créer (« Être
 * contacté » : une demande d'assistance d'un de leurs comptes). Les demandes
 * se traitent dans Assistance › À traiter.
 */
export function useSansSiteWeb(genre: 'ecole' | 'entreprise', ids: string[]) {
  const etablissements = useCollection('etablissements')
  const entreprises = useCollection('entreprises')
  const comptes = useCollection('comptes')
  const demandeurs = new Set(useCollection('demandesAssistance').filter((d) => d.sujet === SUJET_SITE_WEB).map((d) => d.compteId))

  const montrees = new Set(ids)
  const organisations: { id: string; siteWeb?: string }[] = genre === 'ecole' ? etablissements : entreprises
  const sans = organisations.filter((e) => montrees.has(e.id) && !e.siteWeb?.trim()).map((e) => e.id)
  const organisation = (c: (typeof comptes)[number]) => (genre === 'ecole' ? c.ecoleId : c.entrepriseId)
  const demandees = sans.filter((id) => comptes.some((c) => organisation(c) === id && demandeurs.has(c.id))).length
  return { sans: sans.length, total: montrees.size, demandees }
}
