import { ChartColumn, Flag, Handshake, Headset, LayoutDashboard, List, Shield, SlidersVertical, Sparkles, UserRoundPlus, Users, type LucideIcon } from 'lucide-react'

export type RubriqueMenu = {
  id: 'apercu' | 'statistiques' | 'utilisateurs' | 'consultations' | 'moderation' | 'signalements' | 'assistance' | 'referentiels' | 'fonctionnalites' | 'equipe' | 'parametres'
  to: '/admin' | '/admin/statistiques/{-$onglet}' | '/admin/utilisateurs/{-$onglet}' | '/admin/consultations/{-$onglet}' | '/admin/moderation/{-$onglet}' | '/admin/signalements/{-$onglet}' | '/admin/assistance/{-$onglet}' | '/admin/referentiels/{-$onglet}' | '/admin/fonctionnalites' | '/admin/equipe' | '/admin/parametres/{-$onglet}'
  icone: LucideIcon
  /** Réservée au super administrateur (Équipe). */
  superSeulement?: boolean
  /** Affiche en rouge le nombre de signalements à traiter, de demandes d'assistance nouvelles, ou d'entreprises et de profils professionnels à valider. */
  compteur?: 'signalements' | 'assistance' | 'entreprises'
}

/** Le menu de l'administration, dans l'ordre du canevas (libellés : layout › menu). */
export const GROUPES_MENU: { id: 'pilotage' | 'comptes' | 'contenus' | 'plateforme'; rubriques: RubriqueMenu[] }[] = [
  {
    id: 'pilotage',
    rubriques: [
      { id: 'apercu', to: '/admin', icone: LayoutDashboard },
      { id: 'statistiques', to: '/admin/statistiques/{-$onglet}', icone: ChartColumn },
    ],
  },
  {
    id: 'comptes',
    rubriques: [
      { id: 'utilisateurs', to: '/admin/utilisateurs/{-$onglet}', icone: Users, compteur: 'entreprises' },
      { id: 'consultations', to: '/admin/consultations/{-$onglet}', icone: Handshake },
    ],
  },
  {
    id: 'contenus',
    rubriques: [
      { id: 'moderation', to: '/admin/moderation/{-$onglet}', icone: Shield },
      { id: 'signalements', to: '/admin/signalements/{-$onglet}', icone: Flag, compteur: 'signalements' },
      { id: 'assistance', to: '/admin/assistance/{-$onglet}', icone: Headset, compteur: 'assistance' },
      { id: 'referentiels', to: '/admin/referentiels/{-$onglet}', icone: List },
    ],
  },
  {
    id: 'plateforme',
    rubriques: [
      { id: 'fonctionnalites', to: '/admin/fonctionnalites', icone: Sparkles },
      { id: 'equipe', to: '/admin/equipe', icone: UserRoundPlus, superSeulement: true },
      { id: 'parametres', to: '/admin/parametres/{-$onglet}', icone: SlidersVertical },
    ],
  },
]

/** Adresse du site public (« Voir le site YIBOLO ») : le même site, l'administration étant sous /admin. */
export const ADRESSE_SITE = ''

/** L'aperçu d'une fiche publique dans l'administration (« Voir la page publique ») : `/admin/apercu/ecoles/…`. */
export const APERCU_ADMIN = '/admin/apercu'
