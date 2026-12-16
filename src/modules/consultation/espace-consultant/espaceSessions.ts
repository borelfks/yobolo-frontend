import { addDays, addMinutes, format, isBefore, parseISO } from 'date-fns'
import type { SessionFormation } from '@/shared/types'
import type { ChampsSession } from '@/shared/utils/formations'

/*
 * La saisie d'une session de formation (formulaire d'une formation et
 * « Publier une session », un seul code) : une journée (sa date) ou
 * plusieurs jours (du … au …), de l'heure de début à l'heure de fin chaque jour, en ligne ou dans un lieu,
 * les places et le prix d'une place.
 */

export type ModeSession = SessionFormation['mode']
/** Les champs d'une session, tels qu'on les tape. */
export type SaisieSession = { /** Plusieurs jours (du … au …) ; sinon une journée : une seule date. */ plusieursJours: boolean; du: string; au: string; debut: string; fin: string; mode: ModeSession; adresse: string; places: string; prix: string }
/** Les modes d'une formation qui conviennent à une session ouverte à tous (« Sur site » se demande pour une équipe). */
export const modesDeSession = (modes: readonly string[]): ModeSession[] => (['enLigne', 'presentiel'] as const).filter((m) => modes.includes(m))

/** Ce qui ne va pas dans un champ (clé du message, `sessions.fenetre.erreurs`). */
export type ErreurSession = 'jour' | 'au' | 'heures' | 'passee' | 'adresse' | 'places' | 'prix'
export type ErreursSession = Partial<Record<keyof SaisieSession, ErreurSession>>

/** Une journée de formation compte 7 heures : au-delà, la formation dure plusieurs jours. */
const MINUTES_JOURNEE = 420

/** Le nombre de jours d'une formation de cette durée (« 2 jours » = 840 min). */
export const joursDeLaDuree = (minutes?: number) => (minutes && minutes >= MINUTES_JOURNEE ? Math.max(1, Math.round(minutes / MINUTES_JOURNEE)) : 1)

/** Le dernier jour proposé pour un premier jour donné, d'après la durée de la formation. */
export const auParDefaut = (du: string, minutes?: number) => (du ? format(addDays(parseISO(du), joursDeLaDuree(minutes) - 1), 'yyyy-MM-dd') : '')

/** Une session vide, avec ce que la formation propose (durée, mode, lieu, places, prix d'une place). */
export function saisieSession(defauts: { duree?: number; mode: ModeSession; adresse?: string; places?: number; prix?: number }): SaisieSession {
  const parJour = Math.min(defauts.duree ?? MINUTES_JOURNEE, MINUTES_JOURNEE)
  return {
    plusieursJours: joursDeLaDuree(defauts.duree) > 1,
    du: '',
    au: '',
    debut: '09:00',
    fin: format(addMinutes(parseISO('2000-01-01T09:00'), parJour), 'HH:mm'),
    mode: defauts.mode,
    adresse: defauts.adresse ?? '',
    places: String(defauts.places ?? 20),
    prix: defauts.prix === undefined ? '' : String(defauts.prix),
  }
}

/** Ce qui ne va pas dans une session (rien : elle peut être publiée). */
export function erreursSession(v: SaisieSession, maintenant: Date): ErreursSession {
  const e: ErreursSession = {}
  if (!v.du) e.du = 'jour'
  if (v.plusieursJours && v.du && (!v.au || v.au <= v.du)) e.au = 'au'
  if (!v.debut || !v.fin || v.fin <= v.debut) e.fin = 'heures'
  else if (v.du && isBefore(parseISO(`${v.du}T${v.debut}`), maintenant)) e.debut = 'passee'
  if (v.mode === 'presentiel' && v.adresse.trim().length < 3) e.adresse = 'adresse'
  const places = Number(v.places)
  if (!(Number.isInteger(places) && places >= 1 && places <= 1000)) e.places = 'places'
  const prix = Number(v.prix)
  if (!(v.prix.trim() !== '' && Number.isInteger(prix) && prix >= 0)) e.prix = 'prix'
  return e
}

/** Le dernier jour : celui saisi, ou le même pour une journée. */
const dernierJour = (v: SaisieSession) => (v.plusieursJours && v.au ? v.au : v.du)

/** Les champs enregistrés d'une session bien saisie (une place à 0 : session gratuite). */
export const versSession = (v: SaisieSession): ChampsSession => ({
  quand: parseISO(`${v.du}T${v.debut}`).toISOString(),
  fin: parseISO(`${dernierJour(v)}T${v.fin}`).toISOString(),
  mode: v.mode,
  adresse: v.mode === 'presentiel' ? v.adresse.trim() : undefined,
  places: Number(v.places),
  prix: Number(v.prix),
})

/** Ses dates, si elles sont déjà lisibles (pour le résumé sous les champs). */
export const datesLisibles = (v: SaisieSession): Pick<SessionFormation, 'quand' | 'fin'> | undefined =>
  v.du && dernierJour(v) >= v.du && v.debut && v.fin > v.debut ? { quand: parseISO(`${v.du}T${v.debut}`).toISOString(), fin: parseISO(`${dernierJour(v)}T${v.fin}`).toISOString() } : undefined
