import type { Expert, ModeIntervention, PieceIdentite, PrestationConsultant, StatutConsultant } from '@/shared/types'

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
export type ExperienceConsultant = (typeof EXPERIENCES_CONSULTANT)[number]

/** Couleur du badge et clé du libellé de chaque statut de vérification. */
export const TON_CONSULTANT = { 'En attente': 'amber', Validé: 'green', Refusé: 'red' } as const satisfies Record<StatutConsultant, string>
export const CLE_STATUT_CONSULTANT = { 'En attente': 'enAttente', Validé: 'valide', Refusé: 'refuse' } as const satisfies Record<StatutConsultant, string>

/** Le statut d'un consultant : ceux de départ, sans statut, sont validés. */
export const statutConsultant = (x: Pick<Expert, 'statut'>): StatutConsultant => x.statut ?? 'Validé'

/** Un consultant montré sur le site : vérifié par YIBOLO. */
export const consultantVisible = (x: Pick<Expert, 'statut'>) => statutConsultant(x) === 'Validé'
