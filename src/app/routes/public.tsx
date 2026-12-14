import { createRoute, type RouteComponent } from '@tanstack/react-router'
import { PublicLayout } from '@/app/layouts/PublicLayout'
import { ROUTES, ROUTE_PATTERNS as P } from '@/shared/utils/routes'
import { GardeConnexion } from './GardeConnexion'
import { GardeEmploi } from './GardeEmploi'
import { GardeListing } from './GardeListing'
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

/**
 * Une page du cadre public ; `garde` : une école connectée est renvoyée vers son espace (GardeListing) ;
 * `emploi` : une page de l'Emploi d'une personne (GardeEmploi) ; `offres` : une page des offres, lue aussi par une école
 * et un consultant ; `candidatures` : Mes candidatures, d'une personne ou d'un consultant.
 */
const page = (path: string, Page: RouteComponent, garde: boolean | 'emploi' | 'offres' | 'candidatures' = false) =>
  createRoute({
    getParentRoute: () => cadre,
    path,
    component:
      garde === 'emploi' || garde === 'offres' || garde === 'candidatures'
        ? () => (
            <GardeEmploi ecoles={garde === 'offres'} consultants={garde !== 'emploi'}>
              <Page />
            </GardeEmploi>
          )
        : garde
          ? () => (
              <GardeListing>
                <Page />
              </GardeListing>
            )
          : Page,
  })

export const routesPubliques = cadre.addChildren([
  page(P.accueil, Accueil),
  page(P.publication, PublicationLue),
  page(ROUTES.schools, EcolesHub, true),
  page(ROUTES.favorites, Favoris),
  page(P.notifications, MesNotifications),
  page(P.profil, MonProfil),
  page(P.creerEspace, CreerEspace),
  page(P.parametres, MesParametres),
  page(P.training, FormationDetail),
  page(P.drivingSchools, AutoEcoles, true),
  page(P.license, PermisDetail),
  page(P.drivingSchool, AutoEcoleProfil),
  page(P.school, EcoleProfil),
  page(P.schoolType, TypeListing, true),
  page(ROUTES.consultation, Consultants),
  page(P.demander, Demander),
  page(P.comparer, Comparer),
  page(P.devisComparatif, DevisComparatif),
  page(P.consultant, FicheConsultant),
  page(P.salle, Salle),
  page(P.mesConsultations, MesConsultations),
  page(P.mesConsultationsDetail, MesConsultations),
  page(ROUTES.emploi, OffresEmploi, 'offres'),
  page(P.offre, OffreEmploi, 'offres'),
  page(P.candidatures, MesCandidatures, 'candidatures'),
  page(P.mesPublications, MesPublications),
  page(P.profilPro, ProfilProfessionnel, 'emploi'),
  page(ROUTES.courses, HorsPerimetre),
  page(ROUTES.library, HorsPerimetre),
  page(ROUTES.help, Aide),
  page(ROUTES.terms, Conditions),
  // Adresse inconnue : la 404 reste dans le cadre public.
  page('$', NotFound),
])
