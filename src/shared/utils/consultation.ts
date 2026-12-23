import type { DocumentConsultant, Expert, FormatFormation, ModeIntervention, NiveauExpertise, ObjectifDemande, PieceIdentite, PrestationDemande, ResultatDemande, PrestationConsultant, PrestationService, ServiceConsultant, StatutConsultant, StatutVerification, TarificationService, TypeService } from '@/shared/types'

/*
 * L'univers Consultation : les listes fixes du consultant (libellés : common,
 * clé `consultation`), communes à l'inscription, au site et à l'admin.
 */

/** « Ce que vous proposez » : au moins un à l'inscription. */
export const PRESTATIONS_CONSULTANT: readonly PrestationConsultant[] = ['consultation', 'formation']

/** « Mode d'intervention » (images du client) : au moins un à l'inscription. */
export const MODES_INTERVENTION: readonly ModeIntervention[] = ['enLigne', 'presentiel', 'surSite']

/** Les pièces d'identité acceptées. */
export const PIECES_IDENTITE: readonly PieceIdentite[] = ['cni', 'passeport', 'sejour']

/** Les années d'expérience proposées à l'inscription. */
export const EXPERIENCES_CONSULTANT = ['moins2', '2-5', '5-10', '10+'] as const
export type AnneesExperience = (typeof EXPERIENCES_CONSULTANT)[number]

/** Couleur du badge et clé du libellé de chaque statut de vérification. */
export const TON_CONSULTANT = { 'En attente': 'amber', Validé: 'green', Refusé: 'red' } as const satisfies Record<StatutConsultant, string>
export const CLE_STATUT_CONSULTANT = { 'En attente': 'enAttente', Validé: 'valide', Refusé: 'refuse' } as const satisfies Record<StatutConsultant, string>

/** Le statut d'un consultant : ceux de départ, sans statut, sont validés. */
export const statutConsultant = (x: Pick<Expert, 'statut'>): StatutConsultant => x.statut ?? 'Validé'

/** Un consultant montré sur le site : vérifié par YIBOLO. */
export const consultantVisible = (x: Pick<Expert, 'statut'>) => statutConsultant(x) === 'Validé'

/* --- L'espace du consultant et ses services (lots 1 et 2, 2026-12-10) --- */

/** Les types de service, dans l'ordre des listes. */
export const TYPES_SERVICE: readonly TypeService[] = ['consultation', 'formation', 'pack']
/** Le type de prestation d'une consultation. */
export const PRESTATIONS_SERVICE: readonly PrestationService[] = ['conseil', 'audit', 'accompagnement', 'outils']
/** Les types de prestation proposés dans une demande de consultation et un devis comparatif : ceux d'une consultation et la formation. */
export const PRESTATIONS_DEMANDE: readonly PrestationDemande[] = [...PRESTATIONS_SERVICE, 'formation']
/** Le format d'une formation. */
export const FORMATS_FORMATION: readonly FormatFormation[] = ['formation', 'seminaire', 'conference', 'atelier']
/** Le mode de tarification d'une consultation. */
export const TARIFICATIONS: readonly TarificationService[] = ['heure', 'forfait', 'devis']
/** Les niveaux d'une expertise. */
export const NIVEAUX_EXPERTISE: readonly NiveauExpertise[] = ['intermediaire', 'confirme', 'expert']
/** Les types de document qu'un consultant ajoute après son inscription. */
export const TYPES_DOCUMENT: readonly DocumentConsultant['type'][] = ['diplome', 'attestation', 'agrement', 'autre']
/** Durées proposées : une séance de consultation, une formation (une journée compte 7 h), un pack (en mois). */
export const DUREES_SEANCE = [30, 45, 60, 90, 120, 180, 240] as const
export const DUREES_FORMATION = [120, 180, 240, 420, 840, 1260] as const
export const DUREES_PACK = [1, 2, 3, 6, 12] as const
/** La durée la plus longue d'une consultation (« 1 à 2 h », « 3 à 5 jours ») : une séance, ou jusqu'à 1, 2, 3, 5 jours (2026-12-23). */
export const DUREES_MAX_SEANCE = [...DUREES_SEANCE, 420, 840, 1260, 2100] as const
/** Les heures d'ouverture proposées pour les disponibilités, et les durées d'un créneau. */
export const HEURES_DISPONIBILITE = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'] as const
export const CRENEAUX = [30, 45, 60, 90, 120] as const
export const DELAIS_RESERVATION = [2, 12, 24, 48] as const

/* --- Demander une consultation (images du client, 2026-12-13) --- */

/** Objectif principal et résultats attendus d'une demande de consultation. */
export const OBJECTIFS_DEMANDE: readonly ObjectifDemande[] = ['conseil', 'audit', 'projet', 'equipe', 'autre']
export const RESULTATS_DEMANDE: readonly ResultatDemande[] = ['diagnostic', 'recommandations', 'miseEnOeuvre', 'formation']
/** La durée estimée d'une demande de consultation. */
export const DUREES_DEMANDE = ['h1', 'h2', 'demiJournee', 'journee', 'jours', 'semaines'] as const
/** Les durées d'un rendez-vous (un créneau dans le calendrier) ; au-delà, une mission (une période souhaitée). */
export const DUREES_RENDEZ_VOUS: readonly string[] = ['h1', 'h2', 'demiJournee', 'journee']
/** La durée estimée d'une demande, en minutes, pour le rendez-vous que le consultant accepte (une journée de travail : 7 h). */
export const MINUTES_DUREE_DEMANDE: Partial<Record<(typeof DUREES_DEMANDE)[number], number>> = { h1: 60, h2: 120, demiJournee: 240, journee: 420 }
/** La durée estimée qui correspond à un service (sa durée en minutes ; un pack dure des semaines). */
export const dureeDemandeDe = (s?: Pick<ServiceConsultant, 'type' | 'duree'>): (typeof DUREES_DEMANDE)[number] | '' => {
  if (!s) return ''
  if (s.type === 'pack') return 'semaines'
  const m = s.duree ?? 0
  return !m ? '' : m <= 60 ? 'h1' : m <= 120 ? 'h2' : m <= 240 ? 'demiJournee' : m <= 480 ? 'journee' : 'jours'
}

/** Couleur du badge et clé du libellé d'une vérification (expertise, document). */
export const TON_VERIFICATION = { 'En attente': 'amber', Validée: 'green', Refusée: 'red' } as const satisfies Record<StatutVerification, string>
export const CLE_VERIFICATION = { 'En attente': 'enAttente', Validée: 'validee', Refusée: 'refusee' } as const satisfies Record<StatutVerification, string>

/** Les modes d'intervention de plusieurs services, dans l'ordre. */
export const modesDe = (services: Pick<ServiceConsultant, 'modes'>[]) => MODES_INTERVENTION.filter((m) => services.some((s) => s.modes.includes(m)))

/** Une durée en minutes, pour l'afficher : « 45 min », « 3 h », « 2 jours » (une journée de formation compte 7 h). */
export function dureeEnClair(minutes: number): { cle: 'minutes' | 'heures' | 'jours'; n: number } {
  if (minutes >= 420) return { cle: 'jours', n: Math.round(minutes / 420) }
  if (minutes >= 120 || minutes % 60 === 0) return { cle: 'heures', n: minutes / 60 }
  return { cle: 'minutes', n: minutes }
}

/** Le prix « à partir de » d'un consultant : le plus petit tarif de ses services en ligne (consultations et formations ; ni pack ni devis). */
export const prixDeDepart = (services: Pick<ServiceConsultant, 'type' | 'tarif' | 'forfait'>[]) => {
  const prix = services.filter((s) => s.type !== 'pack' && s.tarif !== undefined).map((s) => s.tarif!)
  return prix.length ? Math.min(...prix) : 0
}
