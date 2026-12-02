import { majAdministrateur } from '@/modules/admin/equipe/equipeMembres'
import type { ActiviteSecuriteAdmin, Administrateur, CanauxNotification, PreferencesAffichage } from '@/modules/admin/types'

export type { CanauxNotification, PreferencesAffichage }

/** Les canaux réglables : e-mail et SMS (une notification arrive toujours dans l'application, décision du 2026-12-01). */
export const CANAUX = ['email', 'sms'] as const
export type Canal = (typeof CANAUX)[number]

export const LIGNES_PAR_PAGE = [25, 10, 50, 100] as const

/** Une ligne de l'activité de sécurité d'un administrateur. */
export type ActiviteSecurite = ActiviteSecuriteAdmin

/**
 * Les réglages propres à un administrateur, enregistrés sur son compte (champ
 * `equipe` de la table `comptes`) (champs facultatifs, absents des données de départ).
 */
export type ReglagesAdmin = {
  motDePasse?: Administrateur['motDePasse']
  doubleAuthentification?: boolean
  notifications?: Record<string, CanauxNotification>
  preferences?: PreferencesAffichage
  activiteSecurite?: ActiviteSecurite[]
}

/** Valeurs par défaut des préférences d'affichage (celles du canevas). */
export const PREFERENCES_PAR_DEFAUT: PreferencesAffichage = { periode: '30', lignes: 25, export: 'csv' }

/** Canaux par défaut d'un sujet de notification, tant que l'administrateur n'a rien choisi (valeurs du canevas). */
const CANAUX_PAR_DEFAUT: Record<string, CanauxNotification> = {
  sig: { email: true, sms: false },
  assist: { email: true, sms: false },
  multi: { email: true, sms: true },
  pic: { email: false, sms: false },
  etab: { email: false, sms: false },
  rapport: { email: true, sms: false },
}

/** Les réglages d'un administrateur (lus sur sa ligne). */
export function reglagesDe(a: Administrateur): ReglagesAdmin {
  return a
}

export function preferencesDe(a: Administrateur | null): PreferencesAffichage {
  return (a && reglagesDe(a).preferences) || PREFERENCES_PAR_DEFAUT
}

export function canauxDe(a: Administrateur, sujet: string): CanauxNotification {
  return reglagesDe(a).notifications?.[sujet] ?? CANAUX_PAR_DEFAUT[sujet] ?? { email: false, sms: false }
}

/** Enregistre des réglages sur le compte de l'administrateur. */
export async function enregistrerReglages(a: Administrateur, reglages: ReglagesAdmin) {
  await majAdministrateur(a, reglages)
}
