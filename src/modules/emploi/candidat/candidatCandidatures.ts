import { startOfDay, subMonths } from 'date-fns'
import type { Candidature, Entretien } from '@/shared/types'
import type { EtatCandidature } from '@/shared/utils/entretiens'

/*
 * « Mes candidatures » (image du client, 2026-12-30) : les étapes d'une
 * candidature, la prochaine action du candidat et la dernière mise à jour.
 * Tout est calculé à partir de la candidature et de son entretien.
 */

/** Les étapes d'une candidature, de l'envoi à la décision (les mêmes dans la liste et dans le suivi). */
export const ETAPES_CANDIDATURE = ['envoyee', 'consulte', 'entretien', 'decision'] as const
export type EtapeCandidature = (typeof ETAPES_CANDIDATURE)[number]

/** Chaque étape : faite ou non, et sa date quand on la connaît. Rien n'est promis : ni entretien, ni acceptation. */
export function etapesCandidature(c: Candidature, entretien?: Entretien) {
  const decide = c.statut === 'recrutee' || c.statut === 'refusee'
  return [
    { cle: 'envoyee', faite: true, date: c.le },
    { cle: 'consulte', faite: !!c.vueLe || c.statut !== 'nouvelle', date: c.vueLe },
    { cle: 'entretien', faite: !!entretien || c.statut === 'acceptee' || c.statut === 'recrutee', date: entretien?.quand },
    { cle: 'decision', faite: decide, date: undefined },
  ] as const satisfies readonly { cle: EtapeCandidature; faite: boolean; date?: string }[]
}

/**
 * La prochaine action, vue par le candidat (une clé de texte) ; `aLui` : c'est
 * à lui d'agir (confirmer, préparer l'entretien), compté dans « Prochaines actions ».
 */
export type CleAction = 'consultation' | 'retour' | 'confirmer' | 'preparer' | Exclude<EtatCandidature, 'nouvelle' | 'entretienPropose' | 'entretienProgramme'>
export function prochaineAction(c: Candidature, etat: EtatCandidature): { cle: CleAction; aLui: boolean } {
  if (etat === 'nouvelle') return { cle: c.vueLe ? 'retour' : 'consultation', aLui: false }
  if (etat === 'entretienPropose') return { cle: 'confirmer', aLui: true }
  if (etat === 'entretienProgramme') return { cle: 'preparer', aLui: true }
  return { cle: etat, aLui: false }
}

/** La dernière mise à jour connue : l'envoi, la consultation du dossier, l'entretien (proposé, confirmé, terminé), le retrait. */
export const derniereMiseAJour = (c: Candidature, entretien?: Entretien) =>
  [c.le, c.vueLe, c.retireeLe, entretien?.proposeLe, entretien?.confirmeLe, entretien?.termineLe].filter((x): x is string => !!x).sort().at(-1) ?? c.le

/** Un entretien encore à venir (proposé ou confirmé, aujourd'hui ou plus tard). */
export const entretienAVenir = (e: Entretien, maintenant: Date) => (e.statut === 'propose' || e.statut === 'confirme') && new Date(e.quand) >= startOfDay(maintenant)

/** Les périodes du filtre « Date » : envoyées depuis… */
export const PERIODES_CANDIDATURES = ['30j', '3m', '6m', '12m'] as const
export type PeriodeCandidatures = (typeof PERIODES_CANDIDATURES)[number]
export function debutDePeriode(p: PeriodeCandidatures, maintenant: Date) {
  if (p === '30j') return subMonths(maintenant, 1)
  return subMonths(maintenant, p === '3m' ? 3 : p === '6m' ? 6 : 12)
}

/** Les groupes du graphique « Candidatures par statut » : en examen, entretien, réponse reçue. */
export type GroupeStatut = 'examen' | 'entretien' | 'reponse'
export const groupeStatut = (etat: EtatCandidature): GroupeStatut | undefined =>
  etat === 'retiree' ? undefined : etat === 'recrutee' || etat === 'refusee' ? 'reponse' : etat.startsWith('entretien') ? 'entretien' : 'examen'
