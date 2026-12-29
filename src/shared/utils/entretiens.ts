import i18next from 'i18next'
import { endOfDay, isSameDay, startOfDay } from 'date-fns'
import { data } from '@/data'
import type { Candidature, CompteRenduEntretien, Entretien, FormatEntretien } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { notifier } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/*
 * Les entretiens d'embauche (images du client, 2026-12-15) : l'entreprise
 * propose un entretien (en ligne sur YIBOLO, ou en présentiel), le
 * candidat le confirme ou le décline, il a lieu, l'entreprise le termine, écrit
 * son compte rendu interne et décide. Chacun est prévenu de ce que fait l'autre.
 * Les notifications sont écrites en français, comme les données.
 */

/** On rejoint un entretien en ligne confirmé depuis sa page, le jour prévu. */
export const peutRejoindre = (e: Pick<Entretien, 'statut' | 'format' | 'quand'>, maintenant: Date) => e.statut === 'confirme' && e.format === 'enLigne' && isSameDay(new Date(e.quand), maintenant)

/** L'entretien peut être marqué terminé par l'entreprise à partir de son jour. */
export const peutTerminer = (e: Pick<Entretien, 'statut' | 'quand'>, maintenant: Date) => e.statut === 'confirme' && new Date(e.quand).getTime() <= endOfDay(maintenant).getTime()

/** Les onglets de la liste des entretiens de l'entreprise. */
export const VUES_ENTRETIENS = ['aConfirmer', 'aVenir', 'termines', 'annules'] as const
export type VueEntretiens = (typeof VUES_ENTRETIENS)[number]
/** L'onglet d'un entretien ; un entretien confirmé reste « à venir » tant que l'entreprise ne l'a pas marqué terminé. */
export function vueDe(e: Pick<Entretien, 'statut'>): VueEntretiens {
  if (e.statut === 'annule') return 'annules'
  if (e.statut === 'termine') return 'termines'
  return e.statut === 'propose' ? 'aConfirmer' : 'aVenir'
}

/** Un entretien confirmé dont le jour est passé : à marquer terminé. */
export const enRetard = (e: Pick<Entretien, 'statut' | 'quand'>, maintenant: Date) => e.statut === 'confirme' && new Date(e.quand).getTime() < startOfDay(maintenant).getTime()

/**
 * L'état d'une candidature, le même chez l'entreprise, chez le candidat et dans
 * l'admin (« des statuts cohérents », 2026-12-15). Le parcours : Nouvelle →
 * Acceptée (le dossier plaît : « Programmer un entretien ») → Entretien à
 * confirmer → Entretien programmé → Entretien passé → Recrutée, En attente ou
 * Refusée. Une décision (recrutée, en attente, refusée) l'emporte ; sinon
 * l'entretien en cours ; sinon un entretien passé ; sinon nouvelle ou acceptée.
 */
export type EtatCandidature = 'nouvelle' | 'acceptee' | 'entretienPropose' | 'entretienProgramme' | 'entretienPasse' | 'attente' | 'recrutee' | 'refusee' | 'retiree'
export function etatCandidature(c: Pick<Candidature, 'id' | 'statut'>, entretiens: Entretien[]): EtatCandidature {
  if (c.statut === 'refusee' || c.statut === 'recrutee' || c.statut === 'attente' || c.statut === 'retiree') return c.statut
  const e = entretienDe(entretiens, c.id)
  if (e?.statut === 'propose') return 'entretienPropose'
  if (e?.statut === 'confirme') return 'entretienProgramme'
  if (e?.statut === 'termine') return 'entretienPasse'
  return c.statut
}
export const TON_ETAT_CANDIDATURE = { nouvelle: 'blue', acceptee: 'green', entretienPropose: 'outline', entretienProgramme: 'violet', entretienPasse: 'gray', attente: 'amber', recrutee: 'solid-green', refusee: 'red', retiree: 'gray' } as const satisfies Record<EtatCandidature, string>
/** Les filtres des listes de candidatures : les trois états d'un entretien sont réunis. */
export const FILTRES_ETAT = ['nouvelle', 'acceptee', 'entretien', 'attente', 'recrutee', 'refusee'] as const
/** « Retirée » : seulement chez le candidat (l'entreprise ne voit plus une candidature retirée). */
export type FiltreEtat = (typeof FILTRES_ETAT)[number] | 'retiree'
export const filtreDeLEtat = (e: EtatCandidature): FiltreEtat => (e === 'entretienPropose' || e === 'entretienProgramme' || e === 'entretienPasse' ? 'entretien' : e)
/** On programme un entretien pour une candidature acceptée, qui n'en a pas en cours. */
export const peutProposer = (e: EtatCandidature) => e === 'acceptee'

/** Ce que l'entreprise peut faire d'une candidature, selon son état (liste, dossier, entretien : les mêmes actions partout). */
export type ActionCandidature = 'accepter' | 'programmer' | 'voirEntretien' | 'recruter' | 'attente' | 'refuser' | 'annuler'
export function actionsCandidature(c: Pick<Candidature, 'id' | 'statut'>, entretiens: Entretien[]): ActionCandidature[] {
  const etat = etatCandidature(c, entretiens)
  const apresEntretien = entretiens.some((e) => e.candidatureId === c.id && e.statut === 'termine')
  switch (etat) {
    case 'nouvelle':
      return ['accepter', 'attente', 'refuser']
    case 'acceptee':
      return ['programmer', 'refuser']
    case 'entretienPropose':
    case 'entretienProgramme':
      return ['voirEntretien', 'refuser']
    case 'entretienPasse':
      return ['recruter', 'attente', 'refuser', 'voirEntretien']
    case 'attente':
      // Mise en attente après l'entretien : on recrute ; avant : on accepte le dossier.
      return apresEntretien ? ['recruter', 'refuser', 'voirEntretien'] : ['accepter', 'refuser']
    case 'retiree':
      return []
    default:
      return ['annuler']
  }
}
/** La décision que porte une action. */
export const STATUT_DE_L_ACTION = { accepter: 'acceptee', recruter: 'recrutee', attente: 'attente', refuser: 'refusee', annuler: 'nouvelle' } as const satisfies Partial<Record<ActionCandidature, Candidature['statut']>>

/** L'entretien en cours d'une candidature (le dernier qui n'est pas annulé), s'il y en a un. */
export const entretienDe = (entretiens: Entretien[], candidatureId: string) =>
  entretiens.filter((e) => e.candidatureId === candidatureId && e.statut !== 'annule').sort((a, b) => b.proposeLe.localeCompare(a.proposeLe))[0]

const fr = () => i18next.getFixedT('fr', 'common', 'emploi.entretiens.notifications')
const jour = (quand: string) => formaterDate(quand, 'dateHeure')

/** Prévient les comptes de l'entreprise (son espace et ses invités). */
async function prevenirEntreprise(entrepriseId: string, titre: string, texte: string, vers: string) {
  for (const c of (await data.list('comptes')).filter((x) => x.entrepriseId === entrepriseId)) await notifier(c.id, { type: 'candidature', titre, texte, vers })
}

/** Ce que l'entreprise propose : le format, l'adresse (présentiel), le jour et l'heure, une note. */
export type PropositionEntretien = { format: FormatEntretien; adresse?: string; quand: string; note?: string }

/** L'entreprise propose un entretien (ou modifie sa proposition : le candidat doit la confirmer de nouveau). */
export async function proposerEntretien(c: Candidature, entreprise: { nom: string }, offre: { titre: string }, p: PropositionEntretien, ancien?: Entretien) {
  const t = fr()
  const champs = { format: p.format, adresse: p.format === 'presentiel' ? p.adresse : undefined, quand: p.quand, note: p.note || undefined, statut: 'propose' as const, proposeLe: new Date().toISOString(), confirmeLe: undefined }
  const e = ancien ? ((await data.update('entretiens', ancien.id, champs)) ?? { ...ancien, ...champs }) : await data.create('entretiens', { ...champs, candidatureId: c.id, offreId: c.offreId, entrepriseId: c.entrepriseId, compteId: c.compteId, candidatNom: c.nom }, 'entretien')
  // Le candidat est prévenu, s'il n'a pas coupé les notifications de cette candidature.
  if (c.compteId && c.notifications !== false)
    await notifier(c.compteId, {
      type: 'candidature',
      titre: ancien ? t('modifieTitre') : t('proposeTitre'),
      texte: t(p.format === 'enLigne' ? 'proposeTexteEnLigne' : 'proposeTextePresentiel', { entreprise: entreprise.nom, offre: offre.titre, quand: jour(p.quand) }),
      vers: ROUTES.entretienCandidature(e.id),
    })
  return e
}

/** Le candidat confirme le créneau : l'entreprise est prévenue. */
export async function confirmerEntretien(e: Entretien) {
  const t = fr()
  await data.update('entretiens', e.id, { statut: 'confirme', confirmeLe: new Date().toISOString() })
  await prevenirEntreprise(e.entrepriseId, t('confirmeTitre'), t('confirmeTexte', { nom: e.candidatNom, quand: jour(e.quand) }), ROUTES.entreprise.entretien(e.id))
}

/** Le candidat décline (avec un mot facultatif) : l'entreprise est prévenue et peut proposer un autre créneau. */
export async function declinerEntretien(e: Entretien, motif: string) {
  const t = fr()
  await data.update('entretiens', e.id, { statut: 'annule', annulePar: 'candidat', annuleLe: new Date().toISOString(), motif: motif.trim() || undefined })
  await prevenirEntreprise(e.entrepriseId, t('declineTitre'), [t('declineTexte', { nom: e.candidatNom, quand: jour(e.quand) }), motif.trim() && t('motif', { motif: motif.trim() })].filter(Boolean).join(' '), ROUTES.entreprise.entretien(e.id))
}

/** L'entreprise annule (avec un mot facultatif) : le candidat est prévenu. */
export async function annulerEntretien(e: Entretien, entreprise: { nom: string }, motif: string) {
  const t = fr()
  await data.update('entretiens', e.id, { statut: 'annule', annulePar: 'entreprise', annuleLe: new Date().toISOString(), motif: motif.trim() || undefined })
  const candidature = (await data.list('candidatures')).find((x) => x.id === e.candidatureId)
  if (e.compteId && candidature?.notifications !== false) await notifier(e.compteId, { type: 'candidature', titre: t('annuleTitre'), texte: [t('annuleTexte', { entreprise: entreprise.nom, quand: jour(e.quand) }), motif.trim() && t('motif', { motif: motif.trim() })].filter(Boolean).join(' '), vers: ROUTES.entretienCandidature(e.id) })
}

/** L'entreprise marque l'entretien terminé (fin de l'appel, ou après un entretien en présentiel). */
export const terminerEntretien = (e: Entretien) => data.update('entretiens', e.id, { statut: 'termine', termineLe: new Date().toISOString() })

/** Le compte rendu interne de l'entreprise (jamais vu par le candidat). */
export const enregistrerCompteRendu = (e: Entretien, cr: Omit<CompteRenduEntretien, 'le'>) => data.update('entretiens', e.id, { compteRendu: { ...cr, le: new Date().toISOString() } })

/** Une décision sur la candidature (acceptée, en attente, refusée) clôt son entretien proposé ou programmé. */
export async function cloreEntretien(entretiens: Entretien[], candidatureId: string) {
  for (const e of entretiens.filter((x) => x.candidatureId === candidatureId && (x.statut === 'propose' || x.statut === 'confirme'))) await data.update('entretiens', e.id, { statut: 'annule', annulePar: 'entreprise', annuleLe: new Date().toISOString() })
}
