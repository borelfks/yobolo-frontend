import i18next from 'i18next'
import { addMinutes, parseISO } from 'date-fns'
import { data } from '@/data'
import type { Compte, Expert, InscriptionFormation, MoyenPaiement, ServiceConsultant, SessionFormation } from '@/shared/types'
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

/** Les inscriptions valables d'une session, et ses places restantes. */
export const inscritsDe = (s: Pick<SessionFormation, 'id'>, inscriptions: InscriptionFormation[]) => inscriptions.filter((i) => i.sessionId === s.id && i.statut === 'inscrite')
export const placesRestantes = (s: SessionFormation, inscriptions: InscriptionFormation[]) => Math.max(0, s.places - inscritsDe(s, inscriptions).length)

/** Une session en ligne se rejoint le jour même, de 15 minutes avant son début à sa fin. */
export const peutRejoindreSession = (s: SessionFormation, maintenant: Date) => s.mode === 'enLigne' && s.statut === 'ouverte' && addMinutes(parseISO(s.quand), -15) <= maintenant && finSession(s) > maintenant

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

/** S'inscrire à une session et payer sa place (simulé) ; le consultant est prévenu. */
export async function inscrire(s: SessionFormation, service: ServiceConsultant, client: Compte, moyen: MoyenPaiement, numero: string) {
  const i = await data.create(
    'inscriptionsFormation',
    { reference: reference('INS'), sessionId: s.id, serviceId: service.id, expertId: s.expertId, compteId: client.id, nom: client.name, clientType: typeClientDe(client), montant: s.prix, statut: 'inscrite', le: new Date().toISOString() },
    'ins',
  )
  const paiement = await data.create(
    'paiementsConsultation',
    { reference: reference('YB'), clientCompteId: client.id, clientNom: client.name, expertId: s.expertId, inscriptionId: i.id, libelle: service.titre, montant: s.prix, commission: commissionDe(s.prix), moyen, compte: compteMasque(moyen, numero), statut: 'paye', le: new Date().toISOString() },
    'pay',
  )
  await data.update('inscriptionsFormation', i.id, { paiementId: paiement.id })
  const consultant = await compteDuConsultant(s.expertId)
  if (consultant) await prevenir(consultant.id, fr()('inscriptionTitre'), fr()('inscriptionTexte', { nom: client.name, titre: service.titre, quand: dateEtHeure(s.quand) }), ROUTES.espaceConsultant.sessions(service.id))
  return i
}

/** Le participant annule son inscription : remboursée s'il le fait à temps (annulation gratuite du consultant) ; le consultant est prévenu. */
export async function annulerInscription(i: InscriptionFormation, s: SessionFormation, service: ServiceConsultant, rembourse: boolean) {
  await data.update('inscriptionsFormation', i.id, { statut: 'annulee', annuleePar: 'client' })
  if (i.paiementId && rembourse) await rembourser(i.paiementId)
  const consultant = await compteDuConsultant(i.expertId)
  if (consultant) await prevenir(consultant.id, fr()('desinscriptionTitre'), fr()('desinscriptionTexte', { nom: i.nom, titre: service.titre, quand: dateEtHeure(s.quand) }), ROUTES.espaceConsultant.sessions(service.id))
}

/** Le consultant annule une session : chaque inscrit est remboursé et prévenu, avec le motif. */
export async function annulerSession(s: SessionFormation, service: ServiceConsultant, moi: Pick<Expert, 'nom'>, motif: string) {
  await data.update('sessionsFormation', s.id, { statut: 'annulee', motifAnnulation: motif.trim() })
  const comptes = await data.list('comptes')
  for (const i of inscritsDe(s, await data.list('inscriptionsFormation'))) {
    await data.update('inscriptionsFormation', i.id, { statut: 'annulee', annuleePar: 'consultant' })
    if (i.paiementId) await rembourser(i.paiementId)
    const client = comptes.find((c) => c.id === i.compteId)
    if (client) await notifier(client.id, { type: 'consultation', titre: fr()('sessionAnnuleeTitre'), texte: fr()('sessionAnnuleeTexte', { consultant: moi.nom, titre: service.titre, quand: dateEtHeure(s.quand), motif: motif.trim() }), vers: mesFormationsDe(client) })
  }
}
