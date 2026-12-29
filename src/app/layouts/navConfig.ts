import type { ComponentType } from 'react'
import type { ParseKeys } from 'i18next'
import { CalendarClock, Briefcase, Building2, CalendarDays, CarFront, ChartColumn, FileText, GraduationCap, Heart, House, Inbox, Languages, LayoutDashboard, MessagesSquare, SlidersVertical, UserCheck, UserRound, Star, Users, Video, Wallet } from 'lucide-react'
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
  /** Un nombre à traiter, en pastille rouge (candidatures nouvelles). */
  compteur?: number
}

export const proNav: ProNavItem[] = [
  { labelKey: 'pro.nav.dashboard', to: ROUTES.pro.root, icon: LayoutDashboard, end: true },
  { labelKey: 'pro.nav.profile', to: ROUTES.pro.profile(), icon: Building2 },
  // Sans sous-rubriques (« retire les doublons », 2026-12-15) : la liste des formations a son bouton « Créer une formation », Contenus a ses onglets.
  { labelKey: 'pro.nav.trainings', to: ROUTES.pro.trainings, icon: GraduationCap },
  { labelKey: 'pro.nav.contents', to: ROUTES.pro.contents(), icon: FileText },
  { labelKey: 'pro.nav.statistics', to: ROUTES.pro.statistics, icon: ChartColumn },
  // « Consultations » masqué à la demande (2026-12-29) : la page reste, sans lien dans le menu.
  // { labelKey: 'pro.nav.consultations', to: ROUTES.pro.consultations, icon: Handshake },
  { labelKey: 'pro.nav.favoris', to: ROUTES.pro.favoris, icon: Heart },
  { labelKey: 'pro.nav.settings', to: ROUTES.pro.settings(), icon: SlidersVertical },
]

/** Le menu de l'espace pro d'une auto-école : pas de formations ni de contenus (sa fiche n'en montre pas), mais ses permis et son planning. */
export const proNavAutoEcole: ProNavItem[] = [
  { labelKey: 'pro.nav.dashboard', to: ROUTES.pro.root, icon: LayoutDashboard, end: true },
  { labelKey: 'pro.nav.profileAutoEcole', to: ROUTES.pro.profile(), icon: Building2 },
  { labelKey: 'pro.nav.permis', to: ROUTES.pro.permis, icon: CarFront },
  { labelKey: 'pro.nav.planning', to: ROUTES.pro.planning, icon: CalendarDays },
  { labelKey: 'pro.nav.statistics', to: ROUTES.pro.statistics, icon: ChartColumn },
  // « Consultations » masqué à la demande (2026-12-29) : la page reste, sans lien dans le menu.
  // { labelKey: 'pro.nav.consultations', to: ROUTES.pro.consultations, icon: Handshake },
  { labelKey: 'pro.nav.favoris', to: ROUTES.pro.favoris, icon: Heart },
  { labelKey: 'pro.nav.settings', to: ROUTES.pro.settings(), icon: SlidersVertical },
]

/** Le menu d'un centre linguistique : celui d'un établissement, mais ses formations sont des « Cours de langue » (demande du 2026-12-05). */
export const proNavCentre: ProNavItem[] = proNav.map((i) =>
  i.labelKey === 'pro.nav.profile'
    ? { ...i, labelKey: 'pro.nav.profileCentre' }
    : i.labelKey === 'pro.nav.trainings'
      ? { ...i, labelKey: 'pro.nav.trainingsCentre', icon: Languages }
      : i,
)

/** Le menu de l'espace entreprise (univers Emploi). */
export const entrepriseNav: ProNavItem[] = [
  { labelKey: 'entreprise.nav.dashboard', to: ROUTES.entreprise.root, icon: LayoutDashboard, end: true },
  { labelKey: 'entreprise.nav.profilEntreprise', to: ROUTES.entreprise.profil(), icon: Building2 },
  // Sans sous-rubriques : « Gérer les offres » doublait la rubrique, « Publier une offre » le bouton de la liste (demande du 2026-12-15).
  { labelKey: 'entreprise.nav.offres', to: ROUTES.entreprise.offres, icon: Briefcase },
  { labelKey: 'entreprise.nav.candidatures', to: ROUTES.entreprise.candidatures(), icon: UserCheck },
  { labelKey: 'entreprise.nav.entretiens', to: ROUTES.entreprise.entretiens(), icon: CalendarClock },
  { labelKey: 'entreprise.nav.talents', to: ROUTES.entreprise.talents, icon: Users },
  { labelKey: 'entreprise.nav.statistiques', to: ROUTES.entreprise.statistiques, icon: ChartColumn },
  // « Consultations » masqué à la demande (2026-12-29) : la page reste, sans lien dans le menu.
  // { labelKey: 'entreprise.nav.consultations', to: ROUTES.entreprise.consultations, icon: Handshake },
  { labelKey: 'entreprise.nav.favoris', to: ROUTES.entreprise.favoris, icon: Heart },
  { labelKey: 'entreprise.nav.parametres', to: ROUTES.entreprise.parametres(), icon: SlidersVertical },
]

/** Le menu de l'espace du consultant, comme sur les images du client (11 rubriques). */
export const consultantNav: ProNavItem[] = [
  { labelKey: 'consultant.nav.tableau', to: ROUTES.espaceConsultant.root, icon: LayoutDashboard, end: true },
  { labelKey: 'consultant.nav.profil', to: ROUTES.espaceConsultant.profil(), icon: UserRound },
  // Plus de sous-rubriques « Consultations », « Séminaires & Conférences » (doublons des filtres de la page, 2026-12-15).
  { labelKey: 'consultant.nav.services', to: ROUTES.espaceConsultant.services, icon: MessagesSquare },
  // Les sessions qu'il donne (inscrits, rejoindre le jour prévu, revenus) et les formations qu'il suit (demande du 2026-12-16).
  { labelKey: 'consultant.nav.sessions', to: ROUTES.espaceConsultant.sessions(), icon: GraduationCap },
  { labelKey: 'consultant.nav.agenda', to: ROUTES.espaceConsultant.agenda(), icon: CalendarDays },
  { labelKey: 'consultant.nav.salle', to: ROUTES.espaceConsultant.salle, icon: Video },
  { labelKey: 'consultant.nav.demandes', to: ROUTES.espaceConsultant.demandes, icon: Inbox },
  { labelKey: 'consultant.nav.clients', to: ROUTES.espaceConsultant.clients, icon: Users },
  { labelKey: 'consultant.nav.revenus', to: ROUTES.espaceConsultant.revenus, icon: Wallet },
  { labelKey: 'consultant.nav.avis', to: ROUTES.espaceConsultant.avis, icon: Star },
  { labelKey: 'consultant.nav.statistiques', to: ROUTES.espaceConsultant.statistiques, icon: ChartColumn },
  { labelKey: 'consultant.nav.favoris', to: ROUTES.espaceConsultant.favoris, icon: Heart },
  { labelKey: 'consultant.nav.parametres', to: ROUTES.espaceConsultant.parametres(), icon: SlidersVertical },
]

/** Le menu de l'espace pro selon l'établissement géré. */
export const menuPro = (type?: string) => (type === 'Auto-école' ? proNavAutoEcole : type === 'Centre linguistique' ? proNavCentre : proNav)

/** La rubrique d'un menu ouverte à cette adresse (rappelée à droite du bouton du menu, sur téléphone). */
export const rubriqueOuverte = (nav: ProNavItem[], pathname: string) => [...nav].reverse().find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to))) ?? nav[0]!
