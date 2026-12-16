import i18next from 'i18next'
import { differenceInCalendarDays, differenceInMinutes, parseISO, setHours, setMinutes, startOfDay } from 'date-fns'
import { data } from '@/data'
import type { Compte, InscriptionFormation, MoyenPaiement, ParticipantFormation, ServiceConsultant, SessionFormation } from '@/shared/types'
import { notifier, notifierLesFavoris } from '@/shared/utils/notifications'
import { commissionDe, compteMasque, dateEtHeure, reference, typeClientDe } from '@/shared/utils/reservations'
import { compteDuConsultant, mesConsultationsDe, prevenir } from '@/shared/utils/rendezVous'
import { ROUTES } from '@/shared/utils/routes'

/*
 * Les sessions des formations d'un consultant (séminaire, conférence, atelier,
 * formation ; demande du 2026-12-15) : le consultant publie des sessions (du
 * premier au dernier jour, de l'heure de début à l'heure de fin chaque jour, en
 * ligne ou dans un lieu, des places, le prix d'une place) ; une
 * personne ou une organisation s'inscrit et paie sa place (paiement simulé,
 * 10 % pour YIBOLO, comme un rendez-vous). Un seul code pour le site,
 * l'espace du consultant et l'admin.
 */

/** Les textes des notifications, en français comme les données. */
const fr = () => i18next.getFixedT('fr', 'common', 'consultation.notif.formation')

/** L'état d'une session, calculé à la lecture : à venir, en cours ou passée. */
export type EtatSession = 'aVenir' | 'enCours' | 'passee'
export const finSession = (s: Pick<SessionFormation, 'fin'>) => parseISO(s.fin)
/** Le nombre de jours d'une session, du premier au dernier. */
export const joursSession = (s: Pick<SessionFormation, 'quand' | 'fin'>) => differenceInCalendarDays(parseISO(s.fin), parseISO(s.quand)) + 1
/** La durée de chaque journée, en minutes (de l'heure de début à l'heure de fin). */
export function minutesParJour(s: Pick<SessionFormation, 'quand' | 'fin'>) {
  const debut = parseISO(s.quand)
  const fin = parseISO(s.fin)
  return differenceInMinutes(setMinutes(setHours(debut, fin.getHours()), fin.getMinutes()), debut)
}
export function etatSession(s: SessionFormation, maintenant: Date): EtatSession {
  if (parseISO(s.quand) > maintenant) return 'aVenir'
  return finSession(s) > maintenant ? 'enCours' : 'passee'
}
export const TON_SESSION = { aVenir: 'blue', enCours: 'green', passee: 'gray' } as const satisfies Record<EtatSession, string>

/** Les inscriptions valables d'une session, leurs places prises, et les places restantes. */
export const inscritsDe = (s: Pick<SessionFormation, 'id'>, inscriptions: InscriptionFormation[]) => inscriptions.filter((i) => i.sessionId === s.id)
export const placesPrises = (s: Pick<SessionFormation, 'id'>, inscriptions: InscriptionFormation[]) => inscritsDe(s, inscriptions).reduce((n, i) => n + (i.places || 1), 0)
export const placesRestantes = (s: SessionFormation, inscriptions: InscriptionFormation[]) => Math.max(0, s.places - placesPrises(s, inscriptions))

/** Une place de formation se paie par Mobile Money (pas de carte bancaire, demande du 2026-12-15). */
export const MOYENS_MOBILE: readonly MoyenPaiement[] = ['mtn', 'orange']

/** Le compte a-t-il accès à cette inscription : il l'a payée, ou il y participe ? */
export const participeA = (i: Pick<InscriptionFormation, 'compteId' | 'participants'>, compteId?: string) => !!compteId && (i.compteId === compteId || (i.participants ?? []).some((p) => p.compteId === compteId))
/**
 * Les comptes au nom desquels on suit des formations : le compte, et pour un
 * espace consultant la personne qui le possède (inscrite par elle-même ou
 * par un autre, c'est elle qui participe).
 */
export const comptesQuiSuivent = (c: Pick<Compte, 'id' | 'role' | 'proprietaireId'>) => (c.role === 'consultant' && c.proprietaireId ? [c.id, c.proprietaireId] : [c.id])
/** Le compte suit-il cette inscription (il l'a payée, ou il y participe, lui ou la personne de son espace) ? */
export const suit = (i: Pick<InscriptionFormation, 'compteId' | 'participants'>, c?: Pick<Compte, 'id' | 'role' | 'proprietaireId'>) => !!c && comptesQuiSuivent(c).some((id) => participeA(i, id))
/** Est-il déjà inscrit à la session (comme participant) ? */
export const dejaInscrit = (s: Pick<SessionFormation, 'id'>, inscriptions: InscriptionFormation[], compteId: string) => inscritsDe(s, inscriptions).some((i) => (i.participants ?? []).some((p) => p.compteId === compteId))

/** Pourquoi on ne s'inscrit plus à une session à venir : complète, ou inscriptions fermées par le consultant. */
export type FermetureSession = 'complet' | 'fermee'
export const fermetureDe = (s: SessionFormation, inscriptions: InscriptionFormation[]): FermetureSession | undefined => (s.statut === 'fermee' ? 'fermee' : placesRestantes(s, inscriptions) === 0 ? 'complet' : undefined)

/** La prochaine session d'une formation où l'on peut encore s'inscrire (à venir, ouverte, pas complète). */
export const prochaineSession = (serviceId: string, sessions: SessionFormation[], inscriptions: InscriptionFormation[], maintenant: Date) =>
  sessions.filter((s) => s.serviceId === serviceId && etatSession(s, maintenant) === 'aVenir' && !fermetureDe(s, inscriptions)).toSorted((a, b) => a.quand.localeCompare(b.quand))[0]

/** Une session en ligne se rejoint ses jours prévus, du premier jour jusqu'à sa fin (comme un entretien d'embauche). */
export const peutRejoindreSession = (s: SessionFormation, maintenant: Date) => s.mode === 'enLigne' && maintenant >= startOfDay(parseISO(s.quand)) && finSession(s) > maintenant

/** Où un client retrouve ses formations : une personne dans « Mes formations », une école ou une entreprise dans les Consultations de son espace. */
export const mesFormationsDe = (c: Pick<Compte, 'role' | 'ecoleId'>) => (c.role === 'entreprise' || c.ecoleId ? mesConsultationsDe(c, 'formations') : c.role === 'consultant' ? ROUTES.espaceConsultant.formationsSuivies : ROUTES.mesFormations)
/** Le reçu d'une place payée, ouvert depuis « Mes formations » (une école ou une entreprise : dans l'onglet « Formations » de ses Consultations). */
export const recuFormationDe = (c: Pick<Compte, 'role' | 'ecoleId'>, paiement: string) =>
  c.role === 'entreprise' || c.ecoleId ? `${mesFormationsDe(c)}/${encodeURIComponent(paiement)}` : c.role === 'consultant' ? `${ROUTES.espaceConsultant.formationsSuivies}?recu=${encodeURIComponent(paiement)}` : ROUTES.recuFormation(paiement)
/** Rejoindre une session en ligne depuis « Mes formations » (la salle s'ouvre dans la page). */
export const rejoindreFormation = (c: Pick<Compte, 'role' | 'ecoleId'>, session: string) => {
  const base = mesFormationsDe(c)
  return `${base}${base.includes('?') ? '&' : '?'}rejoindre=${encodeURIComponent(session)}`
}

/** Ce que le consultant saisit pour une session (début, fin, lieu, places, prix d’une place). */
export type ChampsSession = Pick<SessionFormation, 'quand' | 'fin' | 'mode' | 'adresse' | 'places' | 'prix'>

/**
 * Ce que la formation dit de ses sessions, recalculé à chaque session publiée
 * (le consultant ne le saisit qu'une fois, dans la session) : le prix d'une
 * place (le plus bas des sessions payantes, 0 si toutes sont gratuites), les
 * places (pour une demande d'équipe), la durée, les modes (ceux des sessions,
 * et « sur site » si le consultant l'a coché) et le lieu. Les
 * sessions à venir comptent, sinon toutes.
 */
export async function resumerSessions(serviceId: string) {
  const service = (await data.list('servicesConsultant')).find((x) => x.id === serviceId)
  const toutes = (await data.list('sessionsFormation')).filter((x) => x.serviceId === serviceId)
  const maintenant = new Date()
  const aVenir = toutes.filter((x) => finSession(x) > maintenant)
  const sessions = (aVenir.length > 0 ? aVenir : toutes).toSorted((a, b) => a.quand.localeCompare(b.quand))
  const premiere = sessions[0]
  if (!service || !premiere) return
  const payantes = sessions.map((x) => x.prix).filter((p) => p > 0)
  const jours = joursSession(premiere)
  const modes = (['enLigne', 'presentiel', 'surSite'] as const).filter((m) => (m === 'surSite' ? service.modes.includes(m) : sessions.some((x) => x.mode === m)))
  await data.update('servicesConsultant', service.id, {
    tarif: payantes.length > 0 ? Math.min(...payantes) : 0,
    participants: Math.max(...sessions.map((x) => x.places)),
    duree: jours > 1 ? jours * 420 : minutesParJour(premiere),
    modes,
    adresse: sessions.find((x) => x.mode === 'presentiel')?.adresse ?? service.adresse,
  })
}

/** Le consultant publie une session ; les personnes qui gardent cette formation en favori sont prévenues. */
export async function creerSession(service: ServiceConsultant, champs: ChampsSession) {
  const s = await data.create('sessionsFormation', { ...champs, serviceId: service.id, expertId: service.expertId, statut: 'ouverte', le: new Date().toISOString() }, 'ses')
  await resumerSessions(service.id)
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
    { reference: reference('INS'), sessionId: s.id, serviceId: service.id, expertId: s.expertId, compteId: client.id, nom: client.name, clientType: typeClientDe(client), places, participants, montant, le: new Date().toISOString() },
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
  // Chaque participant inscrit par un autre (pas soi-même, ni la personne d'un espace consultant qui s'inscrit).
  for (const p of participants.filter((x) => !comptesQuiSuivent(client).includes(x.compteId))) await notifier(p.compteId, { type: 'consultation', titre: fr()('participantTitre'), texte: fr()('participantTexte', { nom: client.name, titre: service.titre, quand: dateEtHeure(s.quand) }), vers: ROUTES.mesFormations })
  return i
}

/** Le consultant ferme les inscriptions d'une session (elle a lieu), ou les rouvre. */
export async function fermerInscriptions(s: SessionFormation, fermer: boolean) {
  await data.update('sessionsFormation', s.id, { statut: fermer ? 'fermee' : 'ouverte' })
}
