import { createRoute, type RouteComponent } from '@tanstack/react-router'
import { PublicLayout } from '@/app/layouts/PublicLayout'
import { ROUTES, ROUTE_PATTERNS as P } from '@/shared/utils/routes'
import { GardeEspace } from '@/app/layouts/espaces/GardeEspace'
import { GardePersonnel } from '@/app/layouts/espaces/GardePersonnel'
import type { GenreEspace } from '@/modules/compte/auth/espaces'
import { GardeConnexion } from './GardeConnexion'
import {
  Accueil,
  Aide,
  Conditions,
  Consultants,
  CreerEspace,
  FicheConsultant,
  Demander,
  Comparer,
  DevisComparatif,
  MesConsultations,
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
  OffreEmploi,
  OffresEmploi,
  PermisDetail,
  ProfilProfessionnel,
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
 * Une page du cadre public. Ce sont les pages de l'espace personnel : un
 * espace de travail n'y entre pas (GardePersonnel, décision du 2026-12-14),
 * sauf ceux de `espaces` (l'aperçu de sa fiche pour une école, la Consultation
 * pour ses clients, l'aide pour tous…).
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

/** « Mes publications » : une page de l'espace consultant, rangée dans le cadre public (GardeEspace). */
const pageConsultant = (path: string, Page: RouteComponent) =>
  createRoute({
    getParentRoute: () => cadre,
    path,
    component: () => (
      <GardeEspace genre="consultant" partout>
        <Page />
      </GardeEspace>
    ),
  })

export const routesPubliques = cadre.addChildren([
  page(P.accueil, Accueil),
  // Une publication : aussi pour le consultant qui relit la sienne (« Mes publications » › Voir).
  page(P.publication, PublicationLue, ['consultant']),
  page(ROUTES.schools, EcolesHub),
  page(ROUTES.favorites, Favoris),
  // Les notifications : la page mène une école et une entreprise à celles de leur espace ; le consultant lit les siennes ici.
  page(P.notifications, MesNotifications, TOUS),
  page(P.profil, MonProfil),
  page(P.creerEspace, CreerEspace, TOUS),
  page(P.parametres, MesParametres),
  // L'aperçu de sa page publique (« Voir ma page publique ») : sa fiche, ses formations, ses permis.
  page(P.training, FormationDetail, ['ecole']),
  page(P.drivingSchools, AutoEcoles),
  page(P.license, PermisDetail, ['ecole']),
  page(P.drivingSchool, AutoEcoleProfil, ['ecole']),
  page(P.school, EcoleProfil, ['ecole']),
  page(P.schoolType, TypeListing),
  // La Consultation : une école ou une entreprise y cherche un consultant et le demande, en son nom.
  page(ROUTES.consultation, Consultants, CLIENTS),
  page(P.demander, Demander, CLIENTS),
  page(P.comparer, Comparer, CLIENTS),
  page(P.devisComparatif, DevisComparatif, CLIENTS),
  // La page d'un consultant : aussi son aperçu (« Voir ma page publique ») ; la salle : le consultant et ses clients.
  page(P.consultant, FicheConsultant, TOUS),
  page(P.salle, Salle, TOUS),
  // « Mes consultations » mène une école et une entreprise à la rubrique de leur espace.
  page(P.mesConsultations, MesConsultations, CLIENTS),
  page(P.mesConsultationsDetail, MesConsultations, CLIENTS),
  page(ROUTES.emploi, OffresEmploi),
  page(P.offre, OffreEmploi),
  page(P.candidatures, MesCandidatures),
  pageConsultant(P.mesPublications, MesPublications),
  page(P.profilPro, ProfilProfessionnel),
  page(ROUTES.courses, HorsPerimetre),
  page(ROUTES.library, HorsPerimetre),
  page(ROUTES.help, Aide, TOUS),
  page(ROUTES.terms, Conditions, TOUS),
  // Adresse inconnue : la 404 reste dans le cadre public.
  page('$', NotFound, TOUS),
])
