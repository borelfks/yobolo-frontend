import { createRoute, type RouteComponent } from '@tanstack/react-router'
import { PublicLayout } from '@/app/layouts/PublicLayout'
import { ROUTES, ROUTE_PATTERNS as P } from '@/shared/utils/routes'
import { GardePersonnel } from '@/app/layouts/espaces/GardePersonnel'
import type { GenreEspace } from '@/modules/compte/auth/espaces'
import { GardeConnexion } from './GardeConnexion'
import {
  Accueil,
  Aide,
  Conditions,
  Consultants,
  FicheConsultant,
  Demander,
  Comparer,
  DevisComparatif,
  MesConsultations,
  MesFormations,
  FormationConsultant,
  TableauDeBord,
  MesCompetences,
  BureauPrive,
  Salle,
  AutoEcoleProfil,
  AutoEcoles,
  EcoleProfil,
  EcolesHub,
  Favoris,
  FormationDetail,
  HorsPerimetre,
  MesCandidatures,
  MesPublications,
  MesNotifications,
  MesParametres,
  MonProfil,
  NotFound,
  OffreEmploi, EntrepriseEmploi, EntretienCandidature,
  OffresEmploi,
  PermisDetail,
  PreparerProfil,
  DossierCandidat,
  Postuler,
  SuiviCandidature,
  PublicationLue,
  TypeListing,
} from './pages'
import { racine } from './racine'

/** Le cadre des pages publiques (barre du haut, pied de page), réservé aux comptes sauf Aide et Conditions (GardeConnexion). */
const cadre = createRoute({
  getParentRoute: () => racine,
  id: 'public',
  component: () => (
    <GardeConnexion>
      <PublicLayout />
    </GardeConnexion>
  ),
})

/** Les espaces de travail qui sont clients d'un consultant (ils le cherchent, le demandent, le rejoignent en salle). */
const CLIENTS: GenreEspace[] = ['ecole', 'entreprise']
const TOUS: GenreEspace[] = ['ecole', 'entreprise', 'consultant']

/**
 * Une page du cadre public. Les univers (Accueil, École, Consultation, Emploi)
 * sont ouverts à tous les comptes : une école, une entreprise, un consultant
 * voient ce que voient les personnes (demande du 2026-12-28). Les pages du
 * compte d'une personne (profil, favoris, candidatures, profil professionnel…)
 * restent à elle (GardePersonnel) : un espace va à son tableau de bord.
 */
const page = (path: string, Page: RouteComponent, espaces: readonly GenreEspace[] = []) =>
  createRoute({
    getParentRoute: () => cadre,
    path,
    component: () => (
      <GardePersonnel espaces={espaces}>
        <Page />
      </GardePersonnel>
    ),
  })

export const routesPubliques = cadre.addChildren([
  page(P.accueil, Accueil, TOUS),
  // Une publication : aussi pour le consultant qui relit la sienne (« Mes publications » › Voir).
  page(P.publication, PublicationLue, TOUS),
  page(ROUTES.schools, EcolesHub, TOUS),
  // « Mes favoris » d'une personne ; une école, une entreprise, un consultant y est mené à ceux de son espace.
  page(ROUTES.favorites, Favoris, TOUS),
  // Les notifications : la page mène une école et une entreprise à celles de leur espace ; le consultant lit les siennes ici.
  page(P.notifications, MesNotifications, TOUS),
  page(P.profil, MonProfil),
  page(P.parametres, MesParametres),
  // L'aperçu de sa page publique (« Voir ma page publique ») : sa fiche, ses formations, ses permis.
  page(P.training, FormationDetail, TOUS),
  page(P.drivingSchools, AutoEcoles, TOUS),
  page(P.license, PermisDetail, TOUS),
  page(P.drivingSchool, AutoEcoleProfil, TOUS),
  page(P.school, EcoleProfil, TOUS),
  page(P.schoolType, TypeListing, TOUS),
  // La Consultation : une école ou une entreprise y cherche un consultant et le demande, en son nom ; un consultant y trouve les formations qu'il veut suivre (2026-12-16).
  page(ROUTES.consultation, Consultants, TOUS),
  page(P.demander, Demander, CLIENTS),
  page(P.comparer, Comparer, CLIENTS),
  page(P.devisComparatif, DevisComparatif, CLIENTS),
  // La page d'un consultant : aussi son aperçu (« Voir ma page publique ») ; la salle : le consultant et ses clients.
  page(P.consultant, FicheConsultant, TOUS),
  // La page d'une formation : ses sessions, « S’inscrire » ; aussi l'aperçu du consultant.
  page(P.formationConsultant, FormationConsultant, TOUS),
  page(P.salle, Salle, TOUS),
  // « Mes consultations » mène une école et une entreprise à la rubrique de leur espace.
  page(P.mesConsultations, MesConsultations, CLIENTS),
  page(P.mesConsultationsDetail, MesConsultations, CLIENTS),
  // « Mes formations » mène une école et une entreprise à l'onglet « Formations » de leurs Consultations.
  page(P.mesFormations, MesFormations, CLIENTS),
  page(P.recuFormation, MesFormations, CLIENTS),
  page(P.monCompte, TableauDeBord),
  page(P.mesCompetences, MesCompetences),
  page(P.bureauPrive, BureauPrive),
  page(ROUTES.emploi, OffresEmploi, TOUS),
  page(P.offre, OffreEmploi, TOUS),
  // La page d'une entreprise ; l'entreprise y voit l'aperçu de la sienne (« Voir ma page publique »).
  page(P.entrepriseEmploi, EntrepriseEmploi, TOUS),
  // L'entretien d'une candidature, vu par le candidat : il le confirme et le rejoint ici.
  page(P.entretienCandidature, EntretienCandidature),
  // Postuler en trois étapes, le suivi d'une candidature et la conversation avec l'entreprise (document du client, 2026-12-28).
  page(P.postuler, Postuler),
  page(P.candidature, SuiviCandidature),
  page(P.candidatures, MesCandidatures),
  // « Mes publications » : une page du compte (espace personnel), comme avant ; aussi dans l'espace consultant.
  page(P.mesPublications, MesPublications, ['consultant']),
  // Le profil professionnel : le dossier du candidat (document du client, 2026-12-28), qui remplace l'ancienne page en deux onglets.
  page(P.profilPro, DossierCandidat),
  // Le dossier du candidat (image du client, 2026-12-28) : « Préparez votre profil candidat » est aussi ouverte aux visiteurs (GardeConnexion).
  page(P.preparerProfil, PreparerProfil),
  page(ROUTES.courses, HorsPerimetre, TOUS),
  page(ROUTES.library, HorsPerimetre, TOUS),
  page(ROUTES.help, Aide, TOUS),
  page(ROUTES.terms, Conditions, TOUS),
  // Adresse inconnue : la 404 reste dans le cadre public.
  page('$', NotFound, TOUS),
])
