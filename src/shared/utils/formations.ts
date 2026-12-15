import i18next from 'i18next'
import { addMinutes, isSameDay, parseISO } from 'date-fns'
import { data } from '@/data'
import type { Compte, Expert, InscriptionFormation, MoyenPaiement, ParticipantFormation, ServiceConsultant, SessionFormation } from '@/shared/types'
import { notifier, notifierLesFavoris } from '@/shared/utils/notifications'
import { commissionDe, compteMasque, dateEtHeure, reference, typeClientDe } from '@/shared/utils/reservations'
import { compteDuConsultant, mesConsultationsDe, prevenir, rembourser } from '@/shared/utils/rendezVous'
import { ROUTES } from '@/shared/utils/routes'

/*
 * Les sessions des formations d'un consultant (séminaire, conférence, atelier,
 * formation ; demande du 2026-12-15) : le consultant publie des sessions (une
 * date, en ligne ou dans un lieu, des places, le prix d'une place) ; une
 * personne ou une organisation s'inscrit et paie sa place (paiement simulé,
 * 10 % pour YIBOLO, comme un rendez-vous). Un seul code pour le site,
 * l'espace du consultant et l'admin.
 */

/** Les textes des notifications, en français comme les données. */
const fr = () => i18next.getFixedT('fr', 'common', 'consultation.notif.formation')

/** L'état d'une session, calculé à la lecture : annulée, à venir, en cours ou passée. */
export type EtatSession = 'aVenir' | 'enCours' | 'passee' | 'annulee'
export const finSession = (s: Pick<SessionFormation, 'quand' | 'duree'>) => addMinutes(parseISO(s.quand), s.duree)
export function etatSession(s: SessionFormation, maintenant: Date): EtatSession {
  if (s.statut === 'annulee') return 'annulee'
  if (parseISO(s.quand) > maintenant) return 'aVenir'
  return finSession(s) > maintenant ? 'enCours' : 'passee'
}
export const TON_SESSION = { aVenir: 'blue', enCours: 'green', passee: 'gray', annulee: 'red' } as const satisfies Record<EtatSession, string>

/** Les inscriptions valables d'une session, leurs places prises, et les places restantes. */
export const inscritsDe = (s: Pick<SessionFormation, 'id'>, inscriptions: InscriptionFormation[]) => inscriptions.filter((i) => i.sessionId === s.id && i.statut === 'inscrite')
export const placesPrises = (s: Pick<SessionFormation, 'id'>, inscriptions: InscriptionFormation[]) => inscritsDe(s, inscriptions).reduce((n, i) => n + (i.places || 1), 0)
export const placesRestantes = (s: SessionFormation, inscriptions: InscriptionFormation[]) => Math.max(0, s.places - placesPrises(s, inscriptions))

/** Une place de formation se paie par Mobile Money (pas de carte bancaire, demande du 2026-12-15). */
export const MOYENS_MOBILE: readonly MoyenPaiement[] = ['mtn', 'orange']

/** Le compte a-t-il accès à cette inscription : il l'a payée, ou il y participe ? */
export const participeA = (i: Pick<InscriptionFormation, 'compteId' | 'participants'>, compteId?: string) => !!compteId && (i.compteId === compteId || (i.participants ?? []).some((p) => p.compteId === compteId))
/** Est-il déjà inscrit à la session (comme participant) ? */
export const dejaInscrit = (s: Pick<SessionFormation, 'id'>, inscriptions: InscriptionFormation[], compteId: string) => inscritsDe(s, inscriptions).some((i) => (i.participants ?? []).some((p) => p.compteId === compteId))

/** Pourquoi on ne s'inscrit plus à une session à venir : complète, ou inscriptions fermées par le consultant. */
export type FermetureSession = 'complet' | 'fermee'
export const fermetureDe = (s: SessionFormation, inscriptions: InscriptionFormation[]): FermetureSession | undefined => (s.statut === 'fermee' ? 'fermee' : placesRestantes(s, inscriptions) === 0 ? 'complet' : undefined)

/** La prochaine session d'une formation où l'on peut encore s'inscrire (à venir, ouverte, pas complète). */
export const prochaineSession = (serviceId: string, sessions: SessionFormation[], inscriptions: InscriptionFormation[], maintenant: Date) =>
  sessions.filter((s) => s.serviceId === serviceId && etatSession(s, maintenant) === 'aVenir' && !fermetureDe(s, inscriptions)).toSorted((a, b) => a.quand.localeCompare(b.quand))[0]

/** Une session en ligne se rejoint le jour prévu, jusqu'à sa fin (comme un entretien d'embauche). */
export const peutRejoindreSession = (s: SessionFormation, maintenant: Date) => s.mode === 'enLigne' && s.statut !== 'annulee' && isSameDay(parseISO(s.quand), maintenant) && finSession(s) > maintenant

/** Où un client retrouve ses formations : une personne dans « Mes formations », une école ou une entreprise dans les Consultations de son espace. */
export const mesFormationsDe = (c: Pick<Compte, 'role' | 'ecoleId'>) => (c.role === 'entreprise' || c.ecoleId ? mesConsultationsDe(c, 'formations') : ROUTES.mesFormations)
/** Rejoindre une session en ligne depuis « Mes formations » (la salle s'ouvre dans la page). */
export const rejoindreFormation = (c: Pick<Compte, 'role' | 'ecoleId'>, session: string) => `${mesFormationsDe(c)}?rejoindre=${encodeURIComponent(session)}`

/** Le consultant publie une session ; les personnes qui gardent cette formation en favori sont prévenues. */
export async function creerSession(service: ServiceConsultant, champs: Pick<SessionFormation, 'quand' | 'duree' | 'mode' | 'adresse' | 'places' | 'prix'>) {
  const s = await data.create('sessionsFormation', { ...champs, serviceId: service.id, expertId: service.expertId, statut: 'ouverte', le: new Date().toISOString() }, 'ses')
  await notifierLesFavoris(service.id, { type: 'consultation', titre: fr()('nouvelleSessionTitre'), texte: fr()('nouvelleSessionTexte', { titre: service.titre, quand: dateEtHeure(s.quand) }), vers: ROUTES.formationConsultant(service.id) })
  return s
}

/**
 * S'inscrire à une session et payer ses places (simulé ; rien à payer pour
 * une session gratuite) : une place par participant, des personnes inscrites
 * sur YIBOLO (soi-même, son équipe). Refusé s'il ne reste plus assez de places
 * ou si un participant est déjà inscrit ; le consultant est prévenu, et chaque
 * participant inscrit par un autre aussi (la session est dans ses formations).
 */
export async function inscrire(s: SessionFormation, service: ServiceConsultant, client: Compte, participants: ParticipantFormation[], paiement?: { moyen: MoyenPaiement; numero: string }) {
  const actuelle = (await data.list('sessionsFormation')).find((x) => x.id === s.id) ?? s
  const toutes = await data.list('inscriptionsFormation')
  const places = participants.length
  if (actuelle.statut !== 'ouverte' || places < 1 || places > placesRestantes(actuelle, toutes)) throw new Error('places')
  if (participants.some((p) => dejaInscrit(s, toutes, p.compteId))) throw new Error('deja')
  const montant = s.prix * places
  const i = await data.create(
    'inscriptionsFormation',
    { reference: reference('INS'), sessionId: s.id, serviceId: service.id, expertId: s.expertId, compteId: client.id, nom: client.name, clientType: typeClientDe(client), places, participants, montant, statut: 'inscrite', le: new Date().toISOString() },
    'ins',
  )
  // Une session gratuite : rien à payer.
  if (montant > 0 && paiement) {
    const p = await data.create(
      'paiementsConsultation',
      { reference: reference('YB'), clientCompteId: client.id, clientNom: client.name, expertId: s.expertId, inscriptionId: i.id, libelle: service.titre, montant, commission: commissionDe(montant), moyen: paiement.moyen, compte: compteMasque(paiement.moyen, paiement.numero), statut: 'paye', le: new Date().toISOString() },
      'pay',
    )
    await data.update('inscriptionsFormation', i.id, { paiementId: p.id })
  }
  const consultant = await compteDuConsultant(s.expertId)
  if (consultant) await prevenir(consultant.id, fr()('inscriptionTitre'), fr()('inscriptionTexte', { count: places, nom: client.name, titre: service.titre, quand: dateEtHeure(s.quand) }), ROUTES.espaceConsultant.sessions(service.id))
  for (const p of participants.filter((x) => x.compteId !== client.id)) await notifier(p.compteId, { type: 'consultation', titre: fr()('participantTitre'), texte: fr()('participantTexte', { nom: client.name, titre: service.titre, quand: dateEtHeure(s.quand) }), vers: ROUTES.mesFormations })
  return i
}

/** Le consultant ferme les inscriptions d'une session (elle a lieu), ou les rouvre. */
export async function fermerInscriptions(s: SessionFormation, fermer: boolean) {
  await data.update('sessionsFormation', s.id, { statut: fermer ? 'fermee' : 'ouverte' })
}

/** Celui qui a payé annule l'inscription : remboursée s'il le fait à temps (annulation gratuite du consultant) ; le consultant et les autres participants sont prévenus. */
export async function annulerInscription(i: InscriptionFormation, s: SessionFormation, service: ServiceConsultant, rembourse: boolean) {
  await data.update('inscriptionsFormation', i.id, { statut: 'annulee', annuleePar: 'client' })
  if (i.paiementId && rembourse) await rembourser(i.paiementId)
  const consultant = await compteDuConsultant(i.expertId)
  if (consultant) await prevenir(consultant.id, fr()('desinscriptionTitre'), fr()('desinscriptionTexte', { nom: i.nom, titre: service.titre, quand: dateEtHeure(s.quand) }), ROUTES.espaceConsultant.sessions(service.id))
  for (const p of (i.participants ?? []).filter((x) => x.compteId !== i.compteId)) await notifier(p.compteId, { type: 'consultation', titre: fr()('placeAnnuleeTitre'), texte: fr()('placeAnnuleeTexte', { nom: i.nom, titre: service.titre, quand: dateEtHeure(s.quand) }), vers: ROUTES.mesFormations })
}

/** Le consultant annule une session : chaque inscrit est remboursé et prévenu, avec le motif. */
export async function annulerSession(s: SessionFormation, service: ServiceConsultant, moi: Pick<Expert, 'nom'>, motif: string) {
  await data.update('sessionsFormation', s.id, { statut: 'annulee', motifAnnulation: motif.trim() })
  const comptes = await data.list('comptes')
  for (const i of inscritsDe(s, await data.list('inscriptionsFormation'))) {
    await data.update('inscriptionsFormation', i.id, { statut: 'annulee', annuleePar: 'consultant' })
    if (i.paiementId) await rembourser(i.paiementId)
    // Celui qui a payé (remboursé) et chacun de ses participants.
    const prevenus = new Set([i.compteId, ...(i.participants ?? []).map((p) => p.compteId)])
    for (const id of prevenus) {
      const c = comptes.find((x) => x.id === id)
      if (c) await notifier(c.id, { type: 'consultation', titre: fr()('sessionAnnuleeTitre'), texte: fr()('sessionAnnuleeTexte', { consultant: moi.nom, titre: service.titre, quand: dateEtHeure(s.quand), motif: motif.trim() }), vers: mesFormationsDe(c) })
    }
  }
}
