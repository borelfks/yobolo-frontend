import { createRoute, type RouteComponent } from '@tanstack/react-router'
import { EntrepriseLayout } from '@/app/layouts/EntrepriseLayout'
import { ROUTE_PATTERNS as P } from '@/shared/utils/routes'
import { CandidaturesEntreprise, ConsultationsEspace, EditionOffre, FavorisEspace, FicheTalent, OffreEntreprise, EntretiensEntreprise, ProposerEntretien, EntretienEntreprise, InviterUtilisateur, OffresEntreprise, ParametresEntreprise, ProfilEntreprise, StatistiquesEntreprise, TableauEntreprise, Talents } from './pages'
import { racine } from './racine'

/** L'espace entreprise (univers Emploi) : menu de l'entreprise, barre du haut, garde d'accès (EntrepriseLayout). */
const cadre = createRoute({ getParentRoute: () => racine, path: P.entreprise.root, component: EntrepriseLayout })

const page = (path: string, Page: RouteComponent) => createRoute({ getParentRoute: () => cadre, path, component: Page })

export const routesEntreprise = cadre.addChildren([
  page('/', TableauEntreprise),
  page(P.entreprise.profil, ProfilEntreprise),
  page(P.entreprise.offres, OffresEntreprise),
  page(P.entreprise.nouvelleOffre, EditionOffre),
  page(P.entreprise.offre, OffreEntreprise),
  page(P.entreprise.modifierOffre, EditionOffre),
  page(P.entreprise.candidatures, CandidaturesEntreprise),
  page(P.entreprise.entretiens, EntretiensEntreprise),
  page(P.entreprise.nouvelEntretien, ProposerEntretien),
  page(P.entreprise.entretien, EntretienEntreprise),
  page(P.entreprise.modifierEntretien, ProposerEntretien),
  page(P.entreprise.talents, Talents),
  page(P.entreprise.talent, FicheTalent),
  page(P.entreprise.statistiques, StatistiquesEntreprise),
  page(P.favorisEspace, FavorisEspace),
  page(P.consultations, ConsultationsEspace),
  page(P.consultationsDetail, ConsultationsEspace),
  page(P.entreprise.inviter, InviterUtilisateur),
  page(P.entreprise.parametres, ParametresEntreprise),
])
