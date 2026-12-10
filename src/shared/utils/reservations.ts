import { addDays, addMinutes, areIntervalsOverlapping, differenceInHours, format, getISODay, isSameDay, isSameWeek, parseISO, setHours, setMinutes, startOfDay } from 'date-fns'
import { formaterDate } from '@/shared/utils/dates'
import type { Compte, DisponibiliteConsultant, MoyenPaiement, PaiementConsultation, RendezVous, ServiceConsultant, StatutDemande, StatutMission, StatutRendezVous, TypeClient } from '@/shared/types'

/*
 * L'univers Consultation, lots 3 et 4 (2026-12-10) : les créneaux libres d'un
 * consultant, les références, la part de YIBOLO, l'annulation gratuite.
 * Commun au site, à l'espace du consultant et à l'admin.
 */

/** YIBOLO prélève 10 % de chaque paiement (décision du canevas). */
export const COMMISSION = 0.1
export const commissionDe = (montant: number) => Math.round(montant * COMMISSION)

/** Les tranches du budget indicatif d'une demande. */
export const BUDGETS_DEMANDE = ['moins50', 'de50a200', 'de200a500', 'plus500'] as const
export type BudgetDemande = (typeof BUDGETS_DEMANDE)[number]

/** Les moyens de paiement (simulés). */
export const MOYENS_PAIEMENT: readonly MoyenPaiement[] = ['mtn', 'orange', 'carte']

/** Combien de jours à l'avance on peut réserver. */
export const JOURS_RESERVABLES = 21

/** Une référence lisible (« RDV-2026-4821 »). */
export const reference = (prefixe: 'RDV' | 'YB' | 'DEM' | 'MIS' | 'DVC') => `${prefixe}-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`

/** Le type de client d'un compte. */
export const typeClientDe = (c: Pick<Compte, 'role'>): TypeClient => (c.role === 'entreprise' ? 'entreprise' : c.role === 'consultant' ? 'consultant' : c.role === 'utilisateur' ? 'personne' : 'ecole')

/** Un rendez-vous occupe-t-il encore son créneau ? (à payer ou confirmé) */
export const occupe = (r: Pick<RendezVous, 'statut'>) => r.statut === 'aPayer' || r.statut === 'confirme'

/**
 * Les créneaux libres d'un consultant, jour par jour, sur les `jours` qui
 * viennent : ses jours ouverts, ses heures (sans la pause de 12 h à 13 h),
 * pas avant son délai de réservation, ni un jour fermé, ni sur un rendez-vous
 * déjà pris. `duree` : la durée du service (minutes).
 */
export function creneauxLibres(dispo: DisponibiliteConsultant | undefined, rendezVous: RendezVous[], duree: number, maintenant: Date, jours = JOURS_RESERVABLES): { jour: Date; heures: Date[] }[] {
  if (!dispo) return []
  const pris = rendezVous.filter(occupe).map((r) => ({ start: parseISO(r.quand), end: addMinutes(parseISO(r.quand), r.duree) }))
  const auPlusTot = addMinutes(maintenant, dispo.delai * 60)
  const [hD, mD] = dispo.debut.split(':').map(Number)
  const [hF, mF] = dispo.fin.split(':').map(Number)
  const resultat: { jour: Date; heures: Date[] }[] = []
  for (let i = 0; i <= jours; i++) {
    const jour = addDays(startOfDay(maintenant), i)
    if (!dispo.jours.includes(getISODay(jour)) || dispo.fermes.includes(format(jour, 'yyyy-MM-dd'))) continue
    const fin = setMinutes(setHours(jour, hF!), mF!)
    const pause = { start: setHours(jour, 12), end: setHours(jour, 13) }
    const heures: Date[] = []
    for (let debut = setMinutes(setHours(jour, hD!), mD!); addMinutes(debut, duree) <= fin; debut = addMinutes(debut, dispo.creneau)) {
      const creneau = { start: debut, end: addMinutes(debut, duree) }
      if (debut < auPlusTot) continue
      // La pause de midi ne compte pas pour une formation d'une demi-journée ou plus.
      if (dispo.pause && duree <= 120 && areIntervalsOverlapping(creneau, pause)) continue
      if (pris.some((p) => areIntervalsOverlapping(creneau, p))) continue
      heures.push(debut)
    }
    if (heures.length) resultat.push({ jour, heures })
  }
  return resultat
}

/** La durée qu'occupe une réservation dans l'agenda : une formation, une journée au plus ; un pack, son premier rendez-vous (1 h). */
export const dureeReservee = (s: { type: string; duree?: number }) => (s.type === 'pack' ? 60 : Math.min(s.duree ?? 60, 420))

/** Le client peut-il encore annuler (ou reporter) sans frais ? Jusqu'à l'annulation gratuite du consultant (24 h par défaut). */
export const annulationGratuite = (r: Pick<RendezVous, 'quand'>, heures: number, maintenant: Date) => differenceInHours(parseISO(r.quand), maintenant) >= heures

/** Masque un numéro ou une carte pour le reçu (« +237 6•• •• 34 56 », « •••• 4242 »). */
export function compteMasque(moyen: MoyenPaiement, valeur: string) {
  const chiffres = valeur.replace(/\D/g, '')
  if (moyen === 'carte') return `•••• ${chiffres.slice(-4)}`
  const local = chiffres.slice(-9)
  return `+237 ${local.slice(0, 1)}•• •• ${local.slice(5, 7)} ${local.slice(7, 9)}`
}

/** La couleur du badge d'un rendez-vous, d'une demande, d'un paiement. */
export const TON_RDV = { aPayer: 'amber', confirme: 'blue', termine: 'green', annule: 'gray' } as const satisfies Record<StatutRendezVous, string>
export const TON_DEMANDE = { envoyee: 'blue', acceptee: 'green', mission: 'violet', refusee: 'gray' } as const satisfies Record<StatutDemande, string>
export const TON_MISSION = { proposee: 'amber', modification: 'amber', refusee: 'gray', enCours: 'blue', aConfirmer: 'violet', terminee: 'green' } as const satisfies Record<StatutMission, string>
export const TON_PAIEMENT = { paye: 'green', rembourse: 'gray' } as const satisfies Record<PaiementConsultation['statut'], string>

/** « 12 décembre 2026, 10:00 » : la date et l'heure d'un rendez-vous, dans la langue choisie. */
export const dateEtHeure = (iso: string) => `${formaterDate(iso, 'longue')}, ${formaterDate(iso, 'heure')}`

/** Un service se réserve (et se paie) directement s'il a un prix ; « sur devis », il se demande. */
export const reservable = (s: Pick<ServiceConsultant, 'tarif' | 'tarification'>) => s.tarif !== undefined && s.tarification !== 'devis'
/** Le montant d'une réservation : le prix à l'heure fois la durée réservée, sinon le prix du forfait, de la formation ou du pack. */
export const montantDe = (s: Pick<ServiceConsultant, 'type' | 'tarif' | 'tarification' | 'duree'>) => (s.tarification === 'heure' && s.type === 'consultation' ? Math.round(((s.tarif ?? 0) * dureeReservee(s)) / 60) : (s.tarif ?? 0))

/** Quand un consultant a son prochain créneau libre : aujourd'hui, cette semaine, la semaine prochaine (sinon plus tard ou jamais). */
export type Disponibilite = 'aujourdhui' | 'semaine' | 'semaineProchaine'
export function disponibiliteDe(dispo: DisponibiliteConsultant | undefined, rendezVous: RendezVous[], maintenant: Date): Disponibilite | undefined {
  const premier = creneauxLibres(dispo, rendezVous, 60, maintenant, 14)[0]?.heures[0]
  if (!premier) return undefined
  if (isSameDay(premier, maintenant)) return 'aujourdhui'
  if (isSameWeek(premier, maintenant, { weekStartsOn: 1 })) return 'semaine'
  if (isSameWeek(premier, addDays(maintenant, 7), { weekStartsOn: 1 })) return 'semaineProchaine'
  return undefined
}

/** Le délai souhaité et le budget estimatif d'une demande de devis comparatif. */
export const DELAIS_DEVIS = ['semaine1', 'semaines2', 'semaines4', 'mois2', 'plus'] as const
export const BUDGETS_DEVIS = ['moins200', 'de200a500', 'de500a1000', 'plus1000'] as const
