import { data } from '@/data'
import type { Compte, NotificationCompte, PreferenceNotification, SujetNotification, SujetNotificationEcole } from '@/shared/types'

/** Les sujets dont un compte est prévenu (Paramètres › Notifications), dans l'ordre du canevas. Rien sur la Consultation. */
// Préinscription masquée (demande du porteur du projet, 2026-11-25) : 'preRegistration' retiré de la liste.
// Inscription en auto-école masquée (demande du porteur du projet, 2026-11-25) : 'session' retiré de la liste.
export const SUJETS_NOTIFICATION: SujetNotification[] = ['review', 'message', 'candidature', 'profilPro', 'consultation', 'info']
/** Les sujets dont une entreprise est prévenue (Paramètres › Notifications de l'espace entreprise). */
export const SUJETS_NOTIFICATION_ENTREPRISE = ['candidature', 'offre', 'info', 'message'] as const satisfies readonly SujetNotification[]
/** Les sujets dont un consultant est prévenu (Paramètres › Notifications de son espace). */
export const SUJETS_NOTIFICATION_CONSULTANT = ['consultation', 'candidature', 'message', 'info'] as const satisfies readonly SujetNotification[]

/**
 * Les canaux réglables : SMS et e-mail. Une notification arrive toujours dans
 * l'application, quel que soit le réglage (décision du 2026-12-01).
 */
export const CANAUX_NOTIFICATION = ['sms', 'email'] as const
export type CanalNotification = (typeof CANAUX_NOTIFICATION)[number]

/** Ce que le compte a choisi pour un sujet ; par défaut : le SMS (sauf les nouveautés), pas d'e-mail. */
export function preferenceDe(compte: Pick<Compte, 'preferencesNotifications'>, sujet: SujetNotification): PreferenceNotification {
  const p = compte.preferencesNotifications?.[sujet]
  return { sms: p?.sms ?? sujet !== 'info', email: p?.email ?? false }
}

/** Ce qu'on écrit dans une notification : son sujet, son titre, son texte et la page qu'elle ouvre. */
export type NouvelleNotification = Pick<NotificationCompte, 'type' | 'titre' | 'texte' | 'vers'>

/**
 * Prévient un compte (une personne, ou un espace : école, entreprise, consultant) :
 * la notification arrive dans sa liste et sur sa cloche, datée de maintenant.
 */
export async function notifier(compteId: string, notification: NouvelleNotification) {
  const compte = (await data.list('comptes')).find((c) => c.id === compteId)
  if (!compte) return
  await data.create('notificationsCompte', { ...notification, compteId, le: new Date().toISOString(), lu: false }, 'notif')
}

/** Prévient chaque compte qui remplit la condition (l'espace d'une école, d'une entreprise, d'un consultant). */
async function notifierLesComptes(condition: (c: Compte) => boolean, notification: NouvelleNotification) {
  const le = new Date().toISOString()
  for (const c of (await data.list('comptes')).filter(condition)) await data.create('notificationsCompte', { ...notification, compteId: c.id, le, lu: false }, 'notif')
}

/** Prévient les personnes qui ont gardé un élément dans leurs favoris (une école qui publie une actualité), sauf `sauf` (celle qui publie). */
export async function notifierLesFavoris(element: string, notification: NouvelleNotification, sauf?: string) {
  const comptes = new Set((await data.list('favoris')).filter((f) => f.element === element && f.compteId !== sauf).map((f) => f.compteId))
  await notifierLesComptes((c) => comptes.has(c.id), notification)
}

/** Prévient une entreprise : son espace (cloche, Paramètres › Notifications). */
export const notifierEntreprise = (entrepriseId: string, notification: NouvelleNotification) => notifierLesComptes((c) => c.entrepriseId === entrepriseId, notification)

/** Prévient un consultant : son espace consultant. */
export const notifierConsultant = (consultantId: string, notification: NouvelleNotification) => notifierLesComptes((c) => c.consultantId === consultantId, notification)

/* --- Écoles (espace pro) ---------------------------------------------------- */

/** Les sujets dont une école est prévenue, dans l'ordre de ses paramètres. */
export const SUJETS_NOTIFICATION_ECOLE: SujetNotificationEcole[] = ['avis', 'assistance']

/** Le choix par défaut de chaque sujet (l'école le change dans Paramètres › Notifications). */
const PAR_DEFAUT_ECOLE: Record<SujetNotificationEcole, PreferenceNotification> = {
  avis: { sms: false, email: true },
  assistance: { sms: false, email: true },
}

/** La clé d'un choix dans les réglages de l'école (`notifications.sujets.avis.sms`), sans le préfixe `notifications.`. */
export const cleNotificationEcole = (sujet: SujetNotificationEcole, canal: CanalNotification) => `sujets.${sujet}.${canal}`

/** Ce qu'une école a choisi pour un sujet et un canal ; `valeurs` : ses réglages `notifications.*`, sans le préfixe. */
export function preferenceEcole(valeurs: Record<string, string | boolean>, sujet: SujetNotificationEcole, canal: CanalNotification) {
  const v = valeurs[cleNotificationEcole(sujet, canal)]
  return typeof v === 'boolean' ? v : PAR_DEFAUT_ECOLE[sujet][canal]
}

/** Prévient une école (ou une auto-école) : son espace pro (cloche, Paramètres › Notifications). */
export const notifierEcole = (etablissementId: string, notification: NouvelleNotification) => notifierLesComptes((c) => c.ecoleId === etablissementId, notification)
