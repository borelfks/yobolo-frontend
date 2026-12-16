import { addDays, addWeeks } from 'date-fns'
import { data } from '@/data'
import type { Compte, DemandeConsultation, EvenementConvention, DemandeDevis, DevisConsultant, EtapeMission, Expert, LivrableMission, Mission, ModeIntervention, MoyenPaiement, PieceConsultant } from '@/shared/types'
import { jourISO } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { compteDuConsultant, fr, mesConsultationsDe, prevenir } from '@/shared/utils/rendezVous'
import { commissionDe, compteMasque, dateEtHeure, reference } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/*
 * Les écritures de la Consultation, lots 5 à 7 (2026-12-10) : la mission
 * (proposer, accepter et payer l'étape 1, demander une modification, refuser,
 * payer une étape, déposer et valider un livrable, planifier un point d'étape,
 * terminer, confirmer), le devis comparatif (demander, répondre, choisir) et le
 * retrait des gains. Chacune prévient l'autre partie (sujet « Consultations »).
 */

const compte = async (id: string) => (await data.list('comptes')).find((c) => c.id === id)
const versClient = async (m: Pick<Mission, 'clientCompteId' | 'id'>) => {
  const c = await compte(m.clientCompteId)
  return c ? { c, vers: mesConsultationsDe(c, 'missions', m.id) } : null
}
const versConsultant = async (m: Pick<Mission, 'expertId' | 'id'>) => {
  const c = await compteDuConsultant(m.expertId)
  return c ? { c, vers: ROUTES.espaceConsultant.mission(m.id) } : null
}

/* --- Les étapes : payées à leur tour --- */

/** Le montant total d'une mission. */
export const totalMission = (m: Pick<Mission, 'etapes'>) => m.etapes.reduce((n, e) => n + e.montant, 0)
/** L'étape à payer : la première qui ne l'est pas (mission en cours). */
export const etapeAPayer = (m: Pick<Mission, 'etapes' | 'statut'>) => (m.statut === 'enCours' ? m.etapes.find((e) => !e.paiementId) : undefined)
/** L'état d'une étape : payée, à payer (la suivante d'une mission en cours), à venir. */
export const etatEtape = (m: Pick<Mission, 'etapes' | 'statut'>, e: EtapeMission): 'payee' | 'aPayer' | 'aVenir' => (e.paiementId ? 'payee' : etapeAPayer(m)?.id === e.id ? 'aPayer' : 'aVenir')
/** Ce qui empêche de terminer : une étape non payée, un livrable pas encore validé. */
export const peutTerminer = (m: Pick<Mission, 'etapes' | 'livres'>) => m.etapes.every((e) => e.paiementId) && m.livres.length > 0 && m.livres.every((l) => l.statut === 'valide')

async function payerEtape(m: Mission, e: EtapeMission, moyen: MoyenPaiement, numero: string) {
  const p = await data.create(
    'paiementsConsultation',
    { reference: reference('YB'), clientCompteId: m.clientCompteId, clientNom: m.clientNom, expertId: m.expertId, missionId: m.id, etapeId: e.id, libelle: `${m.titre} : ${e.titre}`, montant: e.montant, commission: commissionDe(e.montant), moyen, compte: compteMasque(moyen, numero), statut: 'paye', le: new Date().toISOString() },
    'pay',
  )
  return p
}

/* --- La proposition --- */

export type ChampsProposition = Pick<Mission, 'titre' | 'contexte' | 'objectifs' | 'livrables' | 'etapes' | 'pieces' | 'clauses' | 'message'>

/** La version de la convention (1 pour une mission de départ). */
export const versionDe = (m: Pick<Mission, 'version'>) => m.version ?? 1

/** L'historique de la convention, du plus récent au plus ancien ; une mission de départ sans historique : sa version 1 et sa signature. */
export function historiqueDe(m: Mission): EvenementConvention[] {
  const h = m.historique ?? [{ quoi: 'envoyee' as const, le: m.le, version: 1 }, ...(m.accepteeLe ? [{ quoi: 'signee' as const, le: m.accepteeLe, version: versionDe(m) }] : [])]
  return [...h].sort((a, b) => b.le.localeCompare(a.le))
}
const noter = (m: Mission, e: Omit<EvenementConvention, 'le' | 'version'> & { le?: string; version?: number }): EvenementConvention[] => [...(m.historique ?? historiqueDe(m).reverse()), { le: new Date().toISOString(), version: versionDe(m), ...e }]

/**
 * Le consultant envoie une proposition de mission (la convention, signée de son côté à l'envoi) ou la modifie
 * tant que le client ne l'a pas signée (« Modifier la convention », avec le résumé des modifications) : une
 * nouvelle version ; le client est prévenu.
 */
export async function proposerMission(moi: Expert, champs: ChampsProposition, origine: { demande?: DemandeConsultation; mission?: Mission }, resume?: string) {
  const maintenant = new Date().toISOString()
  let m: Mission
  if (origine.mission) {
    const version = versionDe(origine.mission) + 1
    const maj = { ...champs, statut: 'proposee' as const, modification: undefined, refus: undefined, le: maintenant, version, historique: noter(origine.mission, { quoi: 'envoyee', le: maintenant, version, texte: resume?.trim() || undefined }) }
    await data.update('missions', origine.mission.id, maj)
    m = { ...origine.mission, ...maj }
  } else {
    const d = origine.demande!
    m = await data.create('missions', { reference: reference('MIS'), clientCompteId: d.clientCompteId, clientNom: d.clientNom, clientType: d.clientType, expertId: moi.id, demandeId: d.id, ...champs, livres: [], statut: 'proposee', le: maintenant, version: 1, historique: [{ quoi: 'envoyee', le: maintenant, version: 1 }] }, 'mis')
    await data.update('demandesConsultation', d.id, { statut: 'mission', missionId: m.id, repondueLe: maintenant })
  }
  const cl = await versClient(m)
  if (cl)
    await prevenir(
      cl.c.id,
      origine.mission ? fr()('conventionModifieeTitre') : fr()('propositionTitre'),
      origine.mission
        ? fr()(resume?.trim() ? 'conventionModifieeTexte' : 'conventionModifieeSeule', { consultant: moi.nom, titre: m.titre, version: versionDe(m), resume: resume?.trim(), montant: fcfa(totalMission(m)) })
        : fr()('propositionTexte', { consultant: moi.nom, titre: m.titre, montant: fcfa(totalMission(m)) }),
      cl.vers,
    )
  return m
}

/** Le client accepte la proposition (elle tient lieu de convention) et paie l'étape 1 ; la mission commence. */
export async function accepterMission(m: Mission, moyen: MoyenPaiement, numero: string) {
  const e = m.etapes[0]!
  const p = await payerEtape(m, e, moyen, numero)
  const le = new Date().toISOString()
  await data.update('missions', m.id, { statut: 'enCours', accepteeLe: le, historique: noter(m, { quoi: 'signee', le }), etapes: m.etapes.map((x) => (x.id === e.id ? { ...x, paiementId: p.id } : x)) })
  const co = await versConsultant(m)
  if (co) await prevenir(co.c.id, fr()('missionAccepteeTitre'), fr()('missionAccepteeTexte', { client: m.clientNom, titre: m.titre, montant: fcfa(e.montant) }), co.vers)
}

/** Le client demande une modification (cases cochées, détail) ; le consultant renvoie une nouvelle version. */
export async function demanderModification(m: Mission, points: string[], detail: string, souhaitee?: string) {
  await data.update('missions', m.id, { statut: 'modification', modification: { points, detail: detail.trim(), souhaitee: souhaitee || undefined, le: new Date().toISOString() }, historique: noter(m, { quoi: 'modificationDemandee', texte: [points.join(', '), detail.trim()].filter(Boolean).join(' : ') }) })
  const co = await versConsultant(m)
  if (co) await prevenir(co.c.id, fr()('modificationTitre'), fr()('modificationTexte', { client: m.clientNom, titre: m.titre }), co.vers)
}

/** Le client refuse la proposition (motif) ; la demande est close. */
export async function refuserMission(m: Mission, motif: string, detail?: string) {
  await data.update('missions', m.id, { statut: 'refusee', refus: { motif, detail: detail?.trim() || undefined }, historique: noter(m, { quoi: 'refusee', texte: [motif, detail?.trim()].filter(Boolean).join(' : ') }) })
  const co = await versConsultant(m)
  if (co) await prevenir(co.c.id, fr()('missionRefuseeTitre'), fr()('missionRefuseeTexte', { client: m.clientNom, titre: m.titre, motif }), co.vers)
}

/** Le client paie l'étape suivante ; le consultant est prévenu. */
export async function payerEtapeMission(m: Mission, e: EtapeMission, moyen: MoyenPaiement, numero: string) {
  const p = await payerEtape(m, e, moyen, numero)
  await data.update('missions', m.id, { etapes: m.etapes.map((x) => (x.id === e.id ? { ...x, paiementId: p.id } : x)) })
  const co = await versConsultant(m)
  if (co) await prevenir(co.c.id, fr()('paiementRecuTitre'), fr()('paiementRecuTexte', { client: m.clientNom, montant: fcfa(e.montant), net: fcfa(e.montant - commissionDe(e.montant)) }), co.vers)
}

/* --- Les livrables --- */

/** Le consultant dépose un livrable ; le client le valide ou demande des ajustements. */
export async function deposerLivrable(m: Mission, titre: string, fichier: PieceConsultant) {
  const l: LivrableMission = { id: `l${Date.now()}`, titre: titre.trim(), fichier, le: new Date().toISOString(), statut: 'aValider' }
  await data.update('missions', m.id, { livres: [...m.livres, l] })
  const cl = await versClient(m)
  if (cl) await prevenir(cl.c.id, fr()('livrableDeposeTitre'), fr()('livrableDeposeTexte', { consultant: (await compteDuConsultant(m.expertId))?.name ?? '', titre: l.titre, mission: m.titre }), cl.vers)
}

/** Le client valide le livrable, ou demande des ajustements (motif) ; le consultant est prévenu. */
export async function deciderLivrable(m: Mission, livrableId: string, valide: boolean, motif?: string) {
  const l = m.livres.find((x) => x.id === livrableId)
  if (!l) return
  await data.update('missions', m.id, { livres: m.livres.map((x) => (x.id === livrableId ? { ...x, statut: valide ? 'valide' : 'ajustement', motif: valide ? undefined : motif?.trim() } : x)) })
  const co = await versConsultant(m)
  if (co) await prevenir(co.c.id, valide ? fr()('livrableValideTitre') : fr()('ajustementTitre'), valide ? fr()('livrableValideTexte', { client: m.clientNom, titre: l.titre }) : fr()('ajustementTexte', { client: m.clientNom, titre: l.titre, motif: motif?.trim() ?? '' }), co.vers)
}

/* --- Point d'étape, fin --- */

/** Le consultant planifie un point d'étape (compris dans la mission : rien à payer) ; il s'ajoute aux deux agendas. */
export async function planifierPointEtape(m: Mission, moi: Expert, champs: { objet: string; quand: string; duree: number; mode: ModeIntervention; adresse?: string; message?: string }) {
  const r = await data.create(
    'rendezVous',
    { reference: reference('RDV'), clientCompteId: m.clientCompteId, clientNom: m.clientNom, clientType: m.clientType, expertId: moi.id, missionId: m.id, titre: champs.objet.trim(), quand: champs.quand, duree: champs.duree, mode: champs.mode, adresse: champs.adresse, montant: 0, statut: 'confirme', message: champs.message?.trim() || undefined, le: new Date().toISOString() },
    'rdv',
  )
  const c = await compte(m.clientCompteId)
  if (c) await prevenir(c.id, fr()('pointEtapeTitre'), fr()('pointEtapeTexte', { consultant: moi.nom, mission: m.titre, quand: dateEtHeure(champs.quand) }), mesConsultationsDe(c, 'rendez-vous', r.id))
  return r
}

/** Le consultant marque la mission terminée (toutes les étapes payées, tous les livrables validés) ; le client confirme. */
export async function terminerMission(m: Mission, message?: string) {
  await data.update('missions', m.id, { statut: 'aConfirmer', messageFin: message?.trim() || undefined, termineeLe: new Date().toISOString() })
  const cl = await versClient(m)
  if (cl) await prevenir(cl.c.id, fr()('finTitre'), fr()('finTexte', { titre: m.titre }), cl.vers)
}

/** Le client confirme la fin ; la mission est close (il peut ensuite l'évaluer). */
export async function confirmerFin(m: Mission) {
  await data.update('missions', m.id, { statut: 'terminee', confirmeeLe: new Date().toISOString() })
  const co = await versConsultant(m)
  if (co) await prevenir(co.c.id, fr()('finConfirmeeTitre'), fr()('finConfirmeeTexte', { client: m.clientNom, titre: m.titre }), co.vers)
}

/* --- Le devis comparatif --- */

export type ChampsDemandeDevis = Pick<DemandeDevis, 'titre' | 'domaine' | 'prestation' | 'besoin' | 'delai' | 'budget' | 'mode' | 'pieces' | 'expertIds'>

/** Le client envoie la même demande à 3 consultants au plus ; chacun reçoit un devis à envoyer. */
export async function demanderDevis(client: { compte: Compte; nom: string; type: DemandeDevis['clientType'] }, champs: ChampsDemandeDevis) {
  const dd = await data.create('demandesDevis', { reference: reference('DVC'), clientCompteId: client.compte.id, clientNom: client.nom, clientType: client.type, ...champs, statut: 'ouverte', le: new Date().toISOString() }, 'dvc')
  for (const expertId of champs.expertIds) {
    await data.create('devisConsultant', { demandeDevisId: dd.id, expertId, statut: 'aEnvoyer', livrables: [], modes: [], le: new Date().toISOString() }, 'dv')
    const co = await compteDuConsultant(expertId)
    if (co) await prevenir(co.id, fr()('devisDemandeTitre'), fr()('devisDemandeTexte', { client: client.nom, titre: dd.titre, n: champs.expertIds.length }), ROUTES.espaceConsultant.devis(dd.id))
  }
  return dd
}

/** Le consultant envoie son devis ; le client est prévenu. */
export async function envoyerDevis(dd: DemandeDevis, d: DevisConsultant, moi: Expert, champs: Pick<DevisConsultant, 'montant' | 'semaines' | 'livrables' | 'modes' | 'message'>) {
  await data.update('devisConsultant', d.id, { ...champs, statut: 'envoye', envoyeLe: new Date().toISOString() })
  const c = await compte(dd.clientCompteId)
  if (c) await prevenir(c.id, fr()('devisRecuTitre'), fr()('devisRecuTexte', { consultant: moi.nom, titre: dd.titre, montant: fcfa(champs.montant ?? 0) }), mesConsultationsDe(c, 'devis', dd.id))
}

/** Le consultant ne répond pas à la demande de devis. */
export async function refuserDevis(dd: DemandeDevis, d: DevisConsultant, moi: Expert) {
  await data.update('devisConsultant', d.id, { statut: 'refuse' })
  const c = await compte(dd.clientCompteId)
  if (c) await prevenir(c.id, fr()('devisDeclineTitre'), fr()('devisDeclineTexte', { consultant: moi.nom, titre: dd.titre }), mesConsultationsDe(c, 'devis', dd.id))
}

/** Le client relance un consultant qui n'a pas encore répondu. */
export async function relancerDevis(dd: DemandeDevis, d: DevisConsultant) {
  const co = await compteDuConsultant(d.expertId)
  if (co) await prevenir(co.id, fr()('relanceTitre'), fr()('relanceTexte', { client: dd.clientNom, titre: dd.titre }), ROUTES.espaceConsultant.devis(dd.id))
}

/**
 * Le client choisit un devis : il tient lieu de convention ; une mission
 * commence (acompte de 50 % payé maintenant, le solde à la remise des
 * livrables). Les autres consultants sont prévenus que leur devis n'est pas retenu.
 */
export async function choisirDevis(dd: DemandeDevis, d: DevisConsultant, tous: DevisConsultant[], moyen: MoyenPaiement, numero: string) {
  const montant = d.montant ?? 0
  const acompte = Math.round(montant / 2)
  const aujourdhui = new Date()
  const etapes: EtapeMission[] = [
    { id: 'e1', titre: fr()('etapeAcompte'), montant: acompte, echeance: jourISO(aujourdhui) },
    { id: 'e2', titre: fr()('etapeSolde'), montant: montant - acompte, echeance: jourISO(addWeeks(aujourdhui, d.semaines ?? 4)) },
  ]
  const m = await data.create(
    'missions',
    { reference: reference('MIS'), clientCompteId: dd.clientCompteId, clientNom: dd.clientNom, clientType: dd.clientType, expertId: d.expertId, devisId: dd.id, titre: dd.titre, contexte: dd.besoin, objectifs: [], livrables: d.livrables, etapes, pieces: dd.pieces, livres: [], statut: 'proposee', le: aujourdhui.toISOString(), version: 1, historique: [{ quoi: 'envoyee', le: aujourdhui.toISOString(), version: 1 }] },
    'mis',
  )
  await accepterMission(m, moyen, numero)
  await data.update('devisConsultant', d.id, { statut: 'retenu' })
  await data.update('demandesDevis', dd.id, { statut: 'choisie', choisi: d.expertId, missionId: m.id })
  for (const autre of tous.filter((x) => x.id !== d.id && x.statut !== 'refuse')) {
    await data.update('devisConsultant', autre.id, { statut: 'nonRetenu' })
    const co = await compteDuConsultant(autre.expertId)
    if (co) await prevenir(co.id, fr()('devisNonRetenuTitre'), fr()('devisNonRetenuTexte', { client: dd.clientNom, titre: dd.titre }), ROUTES.espaceConsultant.devis(dd.id))
  }
  return m
}

/* --- Les gains du consultant --- */

/** Ce que le consultant a encaissé (brut), la part de YIBOLO, ce qu'il a déjà retiré et ce qui reste disponible. */
export function gainsDe(paiements: { montant: number; commission: number; statut: 'paye' | 'rembourse' }[], retraits: { montant: number }[]) {
  const payes = paiements.filter((p) => p.statut === 'paye')
  const brut = payes.reduce((n, p) => n + p.montant, 0)
  const frais = payes.reduce((n, p) => n + p.commission, 0)
  const retire = retraits.reduce((n, r) => n + r.montant, 0)
  return { brut, frais, net: brut - frais, retire, disponible: Math.max(0, brut - frais - retire) }
}

/** Un retrait des gains vers le Mobile Money du consultant (simulé : il arrive sous 48 h). */
export async function retirerGains(moi: Expert, montant: number, moyen: MoyenPaiement, numero: string) {
  return data.create('retraits', { expertId: moi.id, montant, moyen, compte: compteMasque(moyen, numero), le: new Date().toISOString() }, 'ret')
}

/** L'échéance proposée d'une nouvelle étape : une semaine de plus par étape. */
export const echeanceParDefaut = (rang: number) => jourISO(addDays(new Date(), 7 * (rang + 1)))
