import type { ComponentType } from 'react'
import type { ParseKeys } from 'i18next'
import { Briefcase, Building2, CalendarClock, CalendarDays, CarFront, ChartColumn, FileText, GraduationCap, Handshake, Heart, House, Inbox, Languages, LayoutDashboard, MessagesSquare, SlidersVertical, UserCheck, UserRound, Star, Users, Video, Wallet } from 'lucide-react'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Les listes de liens des cadres (en-tête public, menu de l'espace pro). Elles gardent des clés de traduction (namespace « common ») :
 * le texte est résolu par `t` dans le cadre, au moment de l'affichage.
 */
type LabelKey = ParseKeys<'layout'>
type Icon = ComponentType<{ className?: string }>

/** `bientot` : univers pas encore ouvert (canevas : grisé, « Bientôt », montré seulement aux comptes connectés). */
export type PublicNavItem = { to: string; labelKey: LabelKey; icon: Icon; end?: boolean; bientot?: boolean }

export const publicNav: PublicNavItem[] = [
  { to: ROUTES.home, labelKey: 'nav.home', icon: House, end: true },
  { to: ROUTES.schools, labelKey: 'nav.school', icon: GraduationCap },
  { to: ROUTES.consultation, labelKey: 'nav.consultation', icon: Users },
  { to: ROUTES.emploi, labelKey: 'nav.employment', icon: Briefcase, bientot: true },
]

export type ProNavItem = {
  labelKey: LabelKey
  to: string
  icon: Icon
  end?: boolean
  children?: { labelKey: LabelKey; to: string }[]
  /** Un nombre à traiter, en pastille rouge (candidatures nouvelles). */
  compteur?: number
}

export const proNav: ProNavItem[] = [
  { labelKey: 'pro.nav.dashboard', to: ROUTES.pro.root, icon: LayoutDashboard, end: true },
  { labelKey: 'pro.nav.profile', to: ROUTES.pro.profile(), icon: Building2 },
  {
    labelKey: 'pro.nav.trainings',
    to: ROUTES.pro.trainings,
    icon: GraduationCap,
    children: [
      { labelKey: 'pro.nav.manageTrainings', to: ROUTES.pro.trainings },
      { labelKey: 'pro.nav.newTraining', to: ROUTES.pro.newTraining },
    ],
  },
  {
    labelKey: 'pro.nav.contents',
    to: ROUTES.pro.contents(),
    icon: FileText,
    children: [
      { labelKey: 'pro.nav.news', to: ROUTES.pro.contents() },
      { labelKey: 'pro.nav.documents', to: ROUTES.pro.contents('documents') },
      { labelKey: 'pro.nav.faq', to: ROUTES.pro.contents('faq') },
    ],
  },
  { labelKey: 'pro.nav.statistics', to: ROUTES.pro.statistics, icon: ChartColumn },
  { labelKey: 'pro.nav.favoris', to: ROUTES.pro.favoris, icon: Heart },
  { labelKey: 'pro.nav.consultations', to: ROUTES.pro.consultations, icon: Handshake },
  { labelKey: 'pro.nav.settings', to: ROUTES.pro.settings(), icon: SlidersVertical },
]

/** Le menu de l'espace pro d'une auto-école : pas de formations ni de contenus (sa fiche n'en montre pas), mais ses permis et son planning. */
export const proNavAutoEcole: ProNavItem[] = [
  { labelKey: 'pro.nav.dashboard', to: ROUTES.pro.root, icon: LayoutDashboard, end: true },
  { labelKey: 'pro.nav.profileAutoEcole', to: ROUTES.pro.profile(), icon: Building2 },
  { labelKey: 'pro.nav.permis', to: ROUTES.pro.permis, icon: CarFront },
  { labelKey: 'pro.nav.planning', to: ROUTES.pro.planning, icon: CalendarDays },
  { labelKey: 'pro.nav.statistics', to: ROUTES.pro.statistics, icon: ChartColumn },
  { labelKey: 'pro.nav.favoris', to: ROUTES.pro.favoris, icon: Heart },
  { labelKey: 'pro.nav.consultations', to: ROUTES.pro.consultations, icon: Handshake },
  { labelKey: 'pro.nav.settings', to: ROUTES.pro.settings(), icon: SlidersVertical },
]

/** Le menu d'un centre linguistique : celui d'un établissement, mais ses formations sont des « Cours de langue » (demande du 2026-12-05). */
export const proNavCentre: ProNavItem[] = proNav.map((i) =>
  i.labelKey === 'pro.nav.profile'
    ? { ...i, labelKey: 'pro.nav.profileCentre' }
    : i.labelKey === 'pro.nav.trainings'
      ? { ...i, labelKey: 'pro.nav.trainingsCentre', icon: Languages, children: [{ labelKey: 'pro.nav.manageCourses', to: ROUTES.pro.trainings }, { labelKey: 'pro.nav.newCourse', to: ROUTES.pro.newTraining }] }
      : i,
)

/** Le menu de l'espace entreprise (univers Emploi). */
export const entrepriseNav: ProNavItem[] = [
  { labelKey: 'entreprise.nav.dashboard', to: ROUTES.entreprise.root, icon: LayoutDashboard, end: true },
  { labelKey: 'entreprise.nav.profilEntreprise', to: ROUTES.entreprise.profil(), icon: Building2 },
  {
    labelKey: 'entreprise.nav.offres',
    to: ROUTES.entreprise.offres,
    icon: Briefcase,
    children: [
      { labelKey: 'entreprise.nav.gererOffres', to: ROUTES.entreprise.offres },
      { labelKey: 'entreprise.nav.publierOffre', to: ROUTES.entreprise.nouvelleOffre },
    ],
  },
  { labelKey: 'entreprise.nav.candidatures', to: ROUTES.entreprise.candidatures(), icon: UserCheck },
  { labelKey: 'entreprise.nav.talents', to: ROUTES.entreprise.talents, icon: Users },
  { labelKey: 'entreprise.nav.statistiques', to: ROUTES.entreprise.statistiques, icon: ChartColumn },
  { labelKey: 'entreprise.nav.consultations', to: ROUTES.entreprise.consultations, icon: Handshake },
  { labelKey: 'entreprise.nav.parametres', to: ROUTES.entreprise.parametres(), icon: SlidersVertical },
]

/** Le menu de l'espace du consultant (univers Consultation, lots 1 et 2) : ses rubriques s'ajoutent lot par lot. */
export const consultantNav: ProNavItem[] = [
  { labelKey: 'consultant.nav.tableau', to: ROUTES.espaceConsultant.root, icon: LayoutDashboard, end: true },
  { labelKey: 'consultant.nav.profil', to: ROUTES.espaceConsultant.profil(), icon: UserRound },
  {
    labelKey: 'consultant.nav.services',
    to: ROUTES.espaceConsultant.services,
    icon: MessagesSquare,
    children: [
      { labelKey: 'consultant.nav.gererServices', to: ROUTES.espaceConsultant.services },
      { labelKey: 'consultant.nav.creerService', to: ROUTES.espaceConsultant.nouveauService() },
    ],
  },
  { labelKey: 'consultant.nav.demandes', to: ROUTES.espaceConsultant.demandes, icon: Inbox },
  { labelKey: 'consultant.nav.missions', to: ROUTES.espaceConsultant.missions, icon: Briefcase },
  { labelKey: 'consultant.nav.agenda', to: ROUTES.espaceConsultant.agenda(), icon: CalendarDays },
  { labelKey: 'consultant.nav.salle', to: ROUTES.espaceConsultant.salle, icon: Video },
  { labelKey: 'consultant.nav.clients', to: ROUTES.espaceConsultant.clients, icon: Users },
  { labelKey: 'consultant.nav.revenus', to: ROUTES.espaceConsultant.revenus, icon: Wallet },
  { labelKey: 'consultant.nav.avis', to: ROUTES.espaceConsultant.avis, icon: Star },
  { labelKey: 'consultant.nav.statistiques', to: ROUTES.espaceConsultant.statistiques, icon: ChartColumn },
  { labelKey: 'consultant.nav.disponibilites', to: ROUTES.espaceConsultant.disponibilites, icon: CalendarClock },
  { labelKey: 'consultant.nav.parametres', to: ROUTES.espaceConsultant.parametres(), icon: SlidersVertical },
]

/** Le menu de l'espace pro selon l'établissement géré. */
export const menuPro = (type?: string) => (type === 'Auto-école' ? proNavAutoEcole : type === 'Centre linguistique' ? proNavCentre : proNav)

/** La rubrique d'un menu ouverte à cette adresse (rappelée à droite du bouton du menu, sur téléphone). */
export const rubriqueOuverte = (nav: ProNavItem[], pathname: string) => [...nav].reverse().find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to))) ?? nav[0]!
