import { addDays, format, getISODay, isSameDay, parseISO } from 'date-fns'
import type { DisponibiliteConsultant, InscriptionFormation, RendezVous, ServiceConsultant, SessionFormation } from '@/shared/types'
import { finSession, joursSession, minutesParJour, placesPrises } from '@/shared/utils/formations'
import { ROUTES } from '@/shared/utils/routes'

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

/**
 * Un élément de l'agenda : un rendez-vous, ou une session de formation mise à
 * la même forme (`session` : ses places prises, sa page). Le consultant suit
 * ainsi ses sessions dans le planning, les prochains et le tableau de bord.
 */
export type ElementAgenda = RendezVous & { session?: { serviceId: string; prises: number; places: number } }

/** Les sessions du consultant, à la forme des rendez-vous : une par jour (une session de deux jours paraît les deux jours). */
export function sessionsDansAgenda(sessions: SessionFormation[], services: ServiceConsultant[], inscriptions: InscriptionFormation[], maintenant: Date): ElementAgenda[] {
  return sessions
    .flatMap((s) => Array.from({ length: Math.max(1, joursSession(s)) }, (_, n) => ({ s, n })))
    .map(({ s, n }) => ({
      id: n === 0 ? s.id : `${s.id}~${n}`,
      reference: '',
      clientCompteId: '',
      clientNom: '',
      clientType: 'personne',
      expertId: s.expertId,
      serviceId: s.serviceId,
      titre: services.find((x) => x.id === s.serviceId)?.titre ?? '',
      quand: addDays(parseISO(s.quand), n).toISOString(),
      duree: minutesParJour(s),
      mode: s.mode,
      adresse: s.adresse,
      montant: s.prix,
      statut: finSession(s) <= maintenant ? 'termine' : 'confirme',
      le: s.le,
      session: { serviceId: s.serviceId, prises: placesPrises(s, inscriptions), places: s.places },
    }))
}

/** La page d'un élément de l'agenda : le rendez-vous, ou les sessions de la formation. */
export const lienAgenda = (r: ElementAgenda) => (r.session ? ROUTES.espaceConsultant.sessions(r.session.serviceId) : ROUTES.espaceConsultant.rendezVous(r.id))
