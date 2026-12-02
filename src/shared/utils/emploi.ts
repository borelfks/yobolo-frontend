import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { ExperienceDemandee, ModeTravail, NiveauEtudes, Offre, StatutCandidature, StatutEntreprise, TailleEntreprise, TypeContrat } from '@/shared/types'

/*
 * L'univers Emploi : les listes de choix (libellés : common, emploi.<liste>.<clé>)
 * et l'état d'une offre. Servent à l'inscription d'une entreprise, à son
 * espace et à l'administration.
 */

export const TAILLES_ENTREPRISE: readonly TailleEntreprise[] = ['1-10', '11-50', '51-200', '201-500', '500+']
export const FONCTIONS_ENTREPRISE = ['directeurGeneral', 'gerant', 'responsableRH', 'chargeRecrutement', 'assistant', 'autre'] as const
export const CONTRATS: readonly TypeContrat[] = ['CDI', 'CDD', 'Stage', 'Alternance', 'Freelance']
/** Les contrats qui ont une durée (en mois). */
export const CONTRATS_A_DUREE: readonly TypeContrat[] = ['CDD', 'Stage', 'Alternance']
export const MODES_TRAVAIL: readonly ModeTravail[] = ['site', 'hybride', 'teletravail']
export const NIVEAUX_ETUDES: readonly NiveauEtudes[] = ['aucun', 'bepc', 'bac', 'bac2', 'licence', 'master', 'doctorat']
export const EXPERIENCES: readonly ExperienceDemandee[] = ['debutant', '1-2', '3-5', '5+']
export const STATUTS_CANDIDATURE: readonly StatutCandidature[] = ['nouvelle', 'retenue', 'refusee']

/** Une offre se termine « bientôt » dans les 7 jours qui précèdent sa date limite. */
const JOURS_BIENTOT = 7

/** L'état d'une offre : en ligne, se termine bientôt, fermée (par l'entreprise ou passée sa date limite, jour compris ouvert). */
export type EtatOffre = 'enLigne' | 'bientot' | 'fermee'
export function etatOffre(o: Pick<Offre, 'fermee' | 'dateLimite'>, aujourdhui: Date): EtatOffre {
  if (o.fermee) return 'fermee'
  const jours = differenceInCalendarDays(parseISO(o.dateLimite), aujourdhui)
  if (jours < 0) return 'fermee'
  return jours <= JOURS_BIENTOT ? 'bientot' : 'enLigne'
}

/** Les jours qui restent avant la date limite (0 : c'est aujourd'hui). */
export const joursRestants = (o: Pick<Offre, 'dateLimite'>, aujourdhui: Date) => differenceInCalendarDays(parseISO(o.dateLimite), aujourdhui)

/** La couleur du badge d'un état ou d'un statut. */
export const TON_ETAT_OFFRE = { enLigne: 'green', bientot: 'amber', fermee: 'gray' } as const satisfies Record<EtatOffre, string>
export const TON_CANDIDATURE = { nouvelle: 'blue', retenue: 'green', refusee: 'red' } as const satisfies Record<StatutCandidature, string>
export const TON_ENTREPRISE = { 'En attente': 'amber', Validée: 'green', Refusée: 'red' } as const satisfies Record<StatutEntreprise, string>
/** La clé de traduction d'un statut d'entreprise (common, emploi.statuts.<clé>). */
export const CLE_STATUT_ENTREPRISE = { 'En attente': 'enAttente', Validée: 'validee', Refusée: 'refusee' } as const satisfies Record<StatutEntreprise, string>
