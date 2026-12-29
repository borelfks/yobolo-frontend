import { createRoute, type RouteComponent } from '@tanstack/react-router'
import { ConsultantLayout } from '@/app/layouts/ConsultantLayout'
import { ROUTE_PATTERNS as P } from '@/shared/utils/routes'
import { AgendaConsultant, AjouterExpertise, ClientsConsultant, DemandesConsultant, ReputationConsultant, RevenusConsultant, StatistiquesConsultant, ParametresConsultant, DevisRecu, FavorisEspace, MissionsConsultant, PropositionMission, ProposerRendezVous, DisponibilitesConsultant, EditionService, SessionsFormation, ProfilConsultant, RendezVousConsultant, SalleConsultant, ServicesConsultant, TableauConsultant } from './pages'
import { racine } from './racine'

/** L'espace du consultant (univers Consultation) : son menu, la barre du haut, réservé à un compte consultant (ConsultantLayout). */
const cadre = createRoute({ getParentRoute: () => racine, path: P.espaceConsultant.root, component: ConsultantLayout })

const page = (path: string, Page: RouteComponent) => createRoute({ getParentRoute: () => cadre, path, component: Page })

export const routesConsultant = cadre.addChildren([
  page('/', TableauConsultant),
  page(P.espaceConsultant.nouvelleExpertise, AjouterExpertise),
  page(P.espaceConsultant.profil, ProfilConsultant),
  page(P.espaceConsultant.services, ServicesConsultant),
  page(P.espaceConsultant.nouveauService, EditionService),
  page(P.espaceConsultant.modifierService, EditionService),
  page(P.espaceConsultant.sessions, SessionsFormation),
  page(P.espaceConsultant.sessionsFormation, SessionsFormation),
  page(P.espaceConsultant.disponibilites, DisponibilitesConsultant),
  page(P.espaceConsultant.demandes, DemandesConsultant),
  page(P.espaceConsultant.demande, DemandesConsultant),
  page(P.espaceConsultant.proposition, PropositionMission),
  page(P.espaceConsultant.proposerRdv, ProposerRendezVous),
  page(P.espaceConsultant.mission, MissionsConsultant),
  page(P.espaceConsultant.nouvelleVersion, PropositionMission),
  page(P.espaceConsultant.devis, DevisRecu),
  page(P.espaceConsultant.clients, ClientsConsultant),
  page(P.espaceConsultant.client, ClientsConsultant),
  page(P.espaceConsultant.revenus, RevenusConsultant),
  page(P.espaceConsultant.facture, RevenusConsultant),
  page(P.espaceConsultant.avis, ReputationConsultant),
  page(P.espaceConsultant.statistiques, StatistiquesConsultant),
  page(P.favorisEspace, FavorisEspace),
  page(P.espaceConsultant.parametres, ParametresConsultant),
  page(P.espaceConsultant.rendezVous, RendezVousConsultant),
  page(P.espaceConsultant.agenda, AgendaConsultant),
  page(P.espaceConsultant.salle, SalleConsultant),
])
