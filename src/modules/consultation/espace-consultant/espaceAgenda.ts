import { format, getISODay, isSameDay, parseISO } from 'date-fns'
import type { DisponibiliteConsultant, RendezVous, ServiceConsultant } from '@/shared/types'

/** Les vues de l'agenda (image du client : Jour, Semaine, Mois). */
export const VUES_AGENDA = ['jour', 'semaine', 'mois'] as const
export type VueAgenda = (typeof VUES_AGENDA)[number]

/** Le genre d'un rendez-vous, pour sa couleur : une consultation, un séminaire (formation), un pack, un point d'étape d'une mission. */
export const GENRES_RDV = ['consultation', 'formation', 'pack', 'point'] as const
export type GenreRdv = (typeof GENRES_RDV)[number]

export const genreDe = (r: RendezVous, services: ServiceConsultant[]): GenreRdv => (r.missionId ? 'point' : (services.find((s) => s.id === r.serviceId)?.type ?? 'consultation'))

/** Les teintes d'un genre (jetons) : le bloc d'un rendez-vous, et sa pastille. */
export const TEINTES_RDV: Record<GenreRdv, { bloc: string; point: string }> = {
  consultation: { bloc: 'border-l-primary bg-primary-wash', point: 'bg-primary' },
  formation: { bloc: 'border-l-tone-violet bg-tone-violet-soft', point: 'bg-tone-violet' },
  pack: { bloc: 'border-l-tone-orange bg-tone-orange-soft', point: 'bg-tone-orange' },
  point: { bloc: 'border-l-tone-teal bg-tone-teal-soft', point: 'bg-tone-teal' },
}

/** Les rendez-vous d'un jour (sans les annulés), dans l'ordre. */
export const rdvDuJour = (rendezVous: RendezVous[], jour: Date) => rendezVous.filter((r) => r.statut !== 'annule' && isSameDay(parseISO(r.quand), jour)).sort((a, b) => a.quand.localeCompare(b.quand))

/** Un jour où le consultant reçoit (ses jours de la semaine, hors jours fermés). */
export const jourOuvert = (dispo: DisponibiliteConsultant | undefined, jour: Date) => !!dispo && dispo.jours.includes(getISODay(jour)) && !dispo.fermes.includes(format(jour, 'yyyy-MM-dd'))

/** L'heure (nombre) d'un « 08:30 ». */
export const heureDe = (hhmm: string | undefined, defaut: number) => (hhmm ? Number(hhmm.slice(0, 2)) : defaut)
