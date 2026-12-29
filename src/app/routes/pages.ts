import { lazy } from 'react'

/**
 * Les pages, chargées à la demande (un fichier téléchargé seulement quand on
 * ouvre la page). Le chargement et les erreurs sont gérés dans chaque cadre
 * (RouteOutlet) et par le routeur (pendingComponent, errorComponent).
 */
const page = <M extends Record<string, unknown>, K extends keyof M>(charger: () => Promise<M>, nom: K) =>
  lazy(() => charger().then((m) => ({ default: m[nom] as React.ComponentType })))

/* Pages publiques */
export const Home = page(() => import('@/modules/landing/pages/Home'), 'Home')
export const HorsPerimetre = page(() => import('@/modules/landing/pages/HorsPerimetre'), 'HorsPerimetre')
export const Accueil = page(() => import('@/modules/communaute/accueil/pages/Accueil'), 'Accueil')
export const PublicationLue = page(() => import('@/modules/communaute/accueil/pages/PublicationLue'), 'PublicationLue')
export const NotFound = page(() => import('@/app/NotFound'), 'NotFound')
export const Aide = page(() => import('@/modules/pages/pages/Aide'), 'Aide')
export const Conditions = page(() => import('@/modules/pages/pages/Conditions'), 'Conditions')

/* Authentification */
export const Connexion = page(() => import('@/modules/compte/auth/pages/Connexion'), 'Connexion')
export const Inscription = page(() => import('@/modules/compte/auth/pages/Inscription'), 'Inscription')
export const MotDePasseOublie = page(() => import('@/modules/compte/auth/pages/MotDePasseOublie'), 'MotDePasseOublie')

/* École : IPES, CFP, Autres */
export const EcolesHub = page(() => import('@/modules/ecole/etablissements/pages/EcolesHub'), 'EcolesHub')
export const TypeListing = page(() => import('@/modules/ecole/etablissements/pages/TypeListing'), 'TypeListing')
export const EcoleProfil = page(() => import('@/modules/ecole/etablissements/pages/EcoleProfil'), 'EcoleProfil')
export const FormationDetail = page(() => import('@/modules/ecole/etablissements/pages/FormationDetail'), 'FormationDetail')

/* École : auto-écoles */
export const AutoEcoles = page(() => import('@/modules/ecole/auto-ecoles/pages/AutoEcoles'), 'AutoEcoles')
export const AutoEcoleProfil = page(() => import('@/modules/ecole/auto-ecoles/pages/AutoEcoleProfil'), 'AutoEcoleProfil')
export const PermisDetail = page(() => import('@/modules/ecole/auto-ecoles/pages/PermisDetail'), 'PermisDetail')

/* Compte de la personne physique */
export const Favoris = page(() => import('@/modules/compte/favoris/pages/Favoris'), 'Favoris')
export const FavorisEspace = page(() => import('@/modules/compte/favoris/pages/Favoris'), 'FavorisEspace')
export const Consultants = page(() => import('@/modules/consultation/consultants/pages/Consultants'), 'Consultants')
export const FicheConsultant = page(() => import('@/modules/consultation/consultants/pages/FicheConsultant'), 'FicheConsultant')
export const Comparer = page(() => import('@/modules/consultation/consultants/pages/Comparer'), 'Comparer')
export const DevisComparatif = page(() => import('@/modules/consultation/consultants/pages/DevisComparatif'), 'DevisComparatif')
export const Demander = page(() => import('@/modules/consultation/consultants/pages/Demander'), 'Demander')
export const Salle = page(() => import('@/modules/consultation/consultants/pages/Salle'), 'Salle')
export const MesConsultations = page(() => import('@/modules/consultation/consultants/pages/MesConsultations'), 'MesConsultations')
export const ConsultationsEspace = page(() => import('@/modules/consultation/consultants/pages/MesConsultations'), 'ConsultationsEspace')
export const OffresEmploi = page(() => import('@/modules/emploi/candidat/pages/OffresEmploi'), 'OffresEmploi')
export const OffreEmploi = page(() => import('@/modules/emploi/candidat/pages/OffreEmploi'), 'OffreEmploi')
export const EntretienCandidature = page(() => import('@/modules/emploi/candidat/pages/EntretienCandidature'), 'EntretienCandidature')
export const EntrepriseEmploi = page(() => import('@/modules/emploi/candidat/pages/EntrepriseEmploi'), 'EntrepriseEmploi')
export const MesPublications = page(() => import('@/modules/communaute/accueil/pages/MesPublications'), 'MesPublications')
export const MesCandidatures = page(() => import('@/modules/emploi/candidat/pages/MesCandidatures'), 'MesCandidatures')
export const Postuler = page(() => import('@/modules/emploi/candidat/pages/Postuler'), 'Postuler')
export const SuiviCandidature = page(() => import('@/modules/emploi/candidat/pages/SuiviCandidature'), 'SuiviCandidature')
export const PreparerProfil = page(() => import('@/modules/emploi/candidat/pages/PreparerProfil'), 'PreparerProfil')
export const DossierCandidat = page(() => import('@/modules/emploi/candidat/pages/DossierCandidat'), 'DossierCandidat')
export const MesNotifications = page(() => import('@/modules/compte/mon-espace/pages/MesNotifications'), 'MesNotifications')
export const MonProfil = page(() => import('@/modules/compte/mon-espace/pages/MonProfil'), 'MonProfil')
export const MesParametres = page(() => import('@/modules/compte/mon-espace/pages/MesParametres'), 'MesParametres')

/* Espace professionnel École */
export const Dashboard = page(() => import('@/modules/ecole/espace-pro/pages/Dashboard'), 'Dashboard')
export const Profil = page(() => import('@/modules/ecole/espace-pro/pages/Profil'), 'Profil')
export const Formations = page(() => import('@/modules/ecole/espace-pro/pages/Formations'), 'Formations')
export const CreerFormation = page(() => import('@/modules/ecole/espace-pro/pages/CreerFormation'), 'CreerFormation')
export const Contenus = page(() => import('@/modules/ecole/espace-pro/pages/Contenus'), 'Contenus')
export const Publication = page(() => import('@/modules/ecole/espace-pro/pages/Publication'), 'Publication')
export const Statistiques = page(() => import('@/modules/ecole/espace-pro/pages/Statistiques'), 'Statistiques')
export const PermisEtTarifs = page(() => import('@/modules/ecole/espace-pro/pages/PermisEtTarifs'), 'PermisEtTarifs')
export const PlanningSessions = page(() => import('@/modules/ecole/espace-pro/pages/PlanningSessions'), 'PlanningSessions')
export const Parametres = page(() => import('@/modules/ecole/espace-pro/pages/Parametres'), 'Parametres')
export const InviterUtilisateur = page(() => import('@/modules/ecole/espace-pro/pages/InviterUtilisateur'), 'InviterUtilisateur')

/*
 * Pages masquées (demande du porteur du projet, 2026-11-25), gardées dans le
 * code mais sans adresse : Preinscription, InscriptionAutoEcole,
 * ModifierInscription, DonnerAvis (remplacée par la fenêtre ModaleAvis),
 * MonEspace, DossierPreinscription, DossierInscription.
 */

/* Espace entreprise (univers Emploi) */
/* Espace du consultant (univers Consultation) */
export const TableauConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/TableauConsultant'), 'TableauConsultant')
export const ProfilConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/ProfilConsultant'), 'ProfilConsultant')
export const AjouterExpertise = page(() => import('@/modules/consultation/espace-consultant/pages/AjouterExpertise'), 'AjouterExpertise')
export const ServicesConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/ServicesConsultant'), 'ServicesConsultant')
export const EditionService = page(() => import('@/modules/consultation/espace-consultant/pages/EditionService'), 'EditionService')
export const SessionsFormation = page(() => import('@/modules/consultation/espace-consultant/pages/SessionsFormation'), 'SessionsFormation')
export const FormationConsultant = page(() => import('@/modules/consultation/consultants/pages/FormationConsultant'), 'FormationConsultant')
export const MesFormations = page(() => import('@/modules/consultation/consultants/pages/MesFormations'), 'MesFormations')
export const TableauDeBord = page(() => import('@/modules/compte/mon-espace/pages/TableauDeBord'), 'TableauDeBord')
export const MesCompetences = page(() => import('@/modules/compte/mon-espace/pages/MesCompetences'), 'MesCompetences')
export const BureauPrive = page(() => import('@/modules/compte/mon-espace/pages/BureauPrive'), 'BureauPrive')
export const DisponibilitesConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/Disponibilites'), 'Disponibilites')
export const DemandesConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/DemandesConsultant'), 'DemandesConsultant')
export const AgendaConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/Agenda'), 'Agenda')
export const RendezVousConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/RendezVousConsultant'), 'RendezVousConsultant')
export const SalleConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/SalleConsultant'), 'SalleConsultant')
export const MissionsConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/MissionsConsultant'), 'MissionsConsultant')
export const ProposerRendezVous = page(() => import('@/modules/consultation/espace-consultant/pages/ProposerRendezVous'), 'ProposerRendezVous')
export const PropositionMission = page(() => import('@/modules/consultation/espace-consultant/pages/PropositionMission'), 'PropositionMission')
export const DevisRecu = page(() => import('@/modules/consultation/espace-consultant/pages/DevisRecu'), 'DevisRecu')
export const ClientsConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/ClientsConsultant'), 'ClientsConsultant')
export const RevenusConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/RevenusConsultant'), 'RevenusConsultant')
export const ReputationConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/ReputationConsultant'), 'ReputationConsultant')
export const ParametresConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/ParametresConsultant'), 'ParametresConsultant')
export const StatistiquesConsultant = page(() => import('@/modules/consultation/espace-consultant/pages/StatistiquesConsultant'), 'StatistiquesConsultant')
export const TableauEntreprise = page(() => import('@/modules/emploi/espace-entreprise/pages/TableauEntreprise'), 'TableauEntreprise')
export const ProfilEntreprise = page(() => import('@/modules/emploi/espace-entreprise/pages/ProfilEntreprise'), 'ProfilEntreprise')
export const OffresEntreprise = page(() => import('@/modules/emploi/espace-entreprise/pages/OffresEntreprise'), 'OffresEntreprise')
export const OffreEntreprise = page(() => import('@/modules/emploi/espace-entreprise/pages/OffreEntreprise'), 'OffreEntreprise')
export const EntretiensEntreprise = page(() => import('@/modules/emploi/espace-entreprise/pages/EntretiensEntreprise'), 'EntretiensEntreprise')
export const ProposerEntretien = page(() => import('@/modules/emploi/espace-entreprise/pages/ProposerEntretien'), 'ProposerEntretien')
export const EntretienEntreprise = page(() => import('@/modules/emploi/espace-entreprise/pages/EntretienEntreprise'), 'EntretienEntreprise')
export const EditionOffre = page(() => import('@/modules/emploi/espace-entreprise/pages/EditionOffre'), 'EditionOffre')
export const CandidaturesEntreprise = page(() => import('@/modules/emploi/espace-entreprise/pages/CandidaturesEntreprise'), 'CandidaturesEntreprise')
export const Talents = page(() => import('@/modules/emploi/espace-entreprise/pages/Talents'), 'Talents')
export const FicheTalent = page(() => import('@/modules/emploi/espace-entreprise/pages/FicheTalent'), 'FicheTalent')
export const StatistiquesEntreprise = page(() => import('@/modules/emploi/espace-entreprise/pages/StatistiquesEntreprise'), 'StatistiquesEntreprise')
export const ParametresEntreprise = page(() => import('@/modules/emploi/espace-entreprise/pages/ParametresEntreprise'), 'ParametresEntreprise')
