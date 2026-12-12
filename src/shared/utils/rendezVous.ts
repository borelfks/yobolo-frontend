import i18next from 'i18next'
import { addMinutes, parseISO } from 'date-fns'
import { data } from '@/data'
import type { Compte, DemandeConsultation, Expert, MoyenPaiement, PaiementConsultation, RendezVous } from '@/shared/types'
import { dateDesDonnees, horodatage } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { notifier, notifierEcole } from '@/shared/utils/notifications'
import { commissionDe, compteMasque, dateEtHeure, occupe, reference } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/*
 * Les écritures de la Consultation (lots 3 et 4) : réserver, payer, demander,
 * accepter ou refuser une demande, annuler, reporter, rembourser, terminer,
 * donner son avis, écrire dans la salle. Chacune prévient les comptes
 * concernés (notification « Consultations », écrite en français comme les
 * données). Un seul code pour le site, l'espace du consultant et l'admin.
 */

/** Les textes des notifications, en français comme les données. */
export const fr = () => i18next.getFixedT('fr', 'common', 'consultation.notif')

/** Prévient un compte : une école dans son espace pro, les autres dans « Mes notifications ». */
export async function prevenir(compteId: string, titre: string, texte: string, vers: string) {
  const compte = (await data.list('comptes')).find((c) => c.id === compteId)
  if (!compte) return
  if (compte.ecoleId) await notifierEcole(compte.ecoleId, { type: 'consultation', titre, texte, date: dateDesDonnees() })
  else await notifier(compte.id, { type: 'consultation', titre, texte, quand: horodatage(), vers })
}
/** Le compte d'un consultant. */
export const compteDuConsultant = async (expertId: string) => (await data.list('comptes')).find((c) => c.consultantId === expertId)
/** Où un client retrouve ses consultations (une école ou une entreprise : dans son espace). */
export const mesConsultationsDe = (c: Pick<Compte, 'role' | 'ecoleId'>, tab?: string, id?: string) => {
  const base = c.role === 'entreprise' ? ROUTES.entreprise.consultations : c.ecoleId ? ROUTES.pro.consultations : ROUTES.mesConsultations
  return id && tab ? `${base}/${tab}/${encodeURIComponent(id)}` : tab ? `${base}/${tab}` : base
}

/** Un paiement simulé (aucun argent n'est débité) : le rendez-vous est confirmé ; le consultant et le client sont prévenus. */
export async function payer(r: RendezVous, moyen: MoyenPaiement, numero: string, client: Compte) {
  const f = fr()
  const paiement = await data.create(
    'paiementsConsultation',
    { reference: reference('YB'), clientCompteId: r.clientCompteId, clientNom: r.clientNom, expertId: r.expertId, rendezVousId: r.id, libelle: r.titre, montant: r.montant, commission: commissionDe(r.montant), moyen, compte: compteMasque(moyen, numero), statut: 'paye', le: new Date().toISOString() },
    'pay',
  )
  await data.update('rendezVous', r.id, { statut: 'confirme', paiementId: paiement.id })
  const consultant = await compteDuConsultant(r.expertId)
  if (consultant) await prevenir(consultant.id, f('reservationTitre'), f('reservationTexte', { client: r.clientNom, titre: r.titre, quand: dateEtHeure(r.quand) }), ROUTES.espaceConsultant.rendezVous(r.id))
  await prevenir(client.id, f('confirmeTitre'), f('confirmeTexte', { titre: r.titre, quand: dateEtHeure(r.quand) }), mesConsultationsDe(client, 'rendez-vous', r.id))
  return paiement
}

/**
 * Demander une consultation ou un devis : le consultant est prévenu. Avec `paiement`
 * (« Payer maintenant », un service à prix fixe), la demande part payée ; elle est
 * remboursée si le consultant refuse.
 */
export async function demander(champs: Omit<DemandeConsultation, 'id' | 'reference' | 'statut' | 'le'>, paiement?: { montant: number; libelle: string; moyen: MoyenPaiement; numero: string }) {
  let d = await data.create('demandesConsultation', { ...champs, reference: reference('DEM'), statut: 'envoyee', le: new Date().toISOString() }, 'dem')
  const f = fr()
  if (paiement) {
    const p = await data.create(
      'paiementsConsultation',
      { reference: reference('YB'), clientCompteId: d.clientCompteId, clientNom: d.clientNom, expertId: d.expertId, demandeId: d.id, libelle: paiement.libelle, montant: paiement.montant, commission: commissionDe(paiement.montant), moyen: paiement.moyen, compte: compteMasque(paiement.moyen, paiement.numero), statut: 'paye', le: new Date().toISOString() },
      'pay',
    )
    await data.update('demandesConsultation', d.id, { paiementId: p.id })
    d = { ...d, paiementId: p.id }
  }
  const consultant = await compteDuConsultant(d.expertId)
  const texte = d.genre === 'devis' ? f('devisDemandeSeulTexte', { client: d.clientNom, objet: d.objet }) : paiement ? f('demandePayeeTexte', { client: d.clientNom, objet: d.objet, montant: fcfa(paiement.montant) }) : f('demandeTexte', { client: d.clientNom, objet: d.objet })
  if (consultant) await prevenir(consultant.id, d.genre === 'devis' ? f('devisDemandeSeulTitre') : f('demandeTitre'), texte, ROUTES.espaceConsultant.demande(d.id))
  return d
}

/**
 * Le consultant accepte la demande sur un créneau, à un prix : un rendez-vous « à payer » ;
 * une demande déjà payée (« Payer maintenant ») donne un rendez-vous confirmé, au prix payé.
 * Le client est prévenu.
 */
export async function accepterDemande(d: DemandeConsultation, moi: Expert, creneau: string, duree: number, montant: number, adresse?: string) {
  const paiement = d.paiementId ? (await data.list('paiementsConsultation')).find((p) => p.id === d.paiementId && p.statut === 'paye') : undefined
  const r = await data.create(
    'rendezVous',
    {
      reference: reference('RDV'), clientCompteId: d.clientCompteId, clientNom: d.clientNom, clientType: d.clientType, expertId: moi.id, serviceId: d.serviceId, demandeId: d.id, titre: d.objet, quand: creneau, duree, mode: d.mode, adresse,
      montant: paiement ? paiement.montant : montant, statut: paiement ? 'confirme' : 'aPayer', paiementId: paiement?.id, message: d.besoin, le: new Date().toISOString(),
    },
    'rdv',
  )
  if (paiement) await data.update('paiementsConsultation', paiement.id, { rendezVousId: r.id })
  await data.update('demandesConsultation', d.id, { statut: 'acceptee', rendezVousId: r.id, repondueLe: new Date().toISOString() })
  const client = (await data.list('comptes')).find((c) => c.id === d.clientCompteId)
  const f = fr()
  if (client) await prevenir(client.id, paiement ? f('confirmeTitre') : f('accepteeTitre'), paiement ? f('confirmeTexte', { titre: d.objet, quand: dateEtHeure(creneau) }) : f('accepteeTexte', { consultant: moi.nom, objet: d.objet, quand: dateEtHeure(creneau) }), mesConsultationsDe(client, 'rendez-vous', r.id))
  return r
}

/** Le consultant refuse la demande, avec un motif transmis au client ; une demande payée est remboursée. */
export async function refuserDemande(d: DemandeConsultation, moi: Expert, motif: string) {
  await data.update('demandesConsultation', d.id, { statut: 'refusee', motif: motif.trim(), repondueLe: new Date().toISOString() })
  const paiement = d.paiementId ? (await data.list('paiementsConsultation')).find((p) => p.id === d.paiementId && p.statut === 'paye') : undefined
  if (paiement) await rembourser(paiement.id)
  const client = (await data.list('comptes')).find((c) => c.id === d.clientCompteId)
  const f = fr()
  if (client)
    await prevenir(
      client.id,
      f('refuseeTitre'),
      paiement ? f('refuseeRembourseeTexte', { consultant: moi.nom, objet: d.objet, motif: motif.trim(), montant: fcfa(paiement.montant) }) : f('refuseeTexte', { consultant: moi.nom, objet: d.objet, motif: motif.trim() }),
      mesConsultationsDe(client, 'demandes', d.id),
    )
}

/** Rembourse un paiement (annulation à temps, annulation par le consultant, décision de l'équipe). */
export async function rembourser(paiementId: string) {
  await data.update('paiementsConsultation', paiementId, { statut: 'rembourse', rembourseLe: new Date().toISOString() })
}

/**
 * L'équipe YIBOLO rembourse un paiement (litige, problème signalé) : le
 * rendez-vous encore à venir est annulé ; le client et le consultant sont prévenus.
 */
export async function rembourserParYibolo(p: PaiementConsultation, motif: string) {
  await rembourser(p.id)
  const r = (await data.list('rendezVous')).find((x) => x.id === p.rendezVousId)
  if (r && occupe(r)) await data.update('rendezVous', r.id, { statut: 'annule', annulePar: 'yibolo', motifAnnulation: motif.trim() || undefined })
  const f = fr()
  const client = (await data.list('comptes')).find((c) => c.id === p.clientCompteId)
  if (client) await prevenir(client.id, f('rembourseTitre'), f('rembourseTexte', { montant: fcfa(p.montant), titre: p.libelle, motif: motif.trim() }), mesConsultationsDe(client, 'paiements'))
  const consultant = await compteDuConsultant(p.expertId)
  if (consultant) await prevenir(consultant.id, f('rembourseTitre'), f('rembourseConsultant', { client: p.clientNom, titre: p.libelle, motif: motif.trim() }), r ? ROUTES.espaceConsultant.rendezVous(r.id) : p.demandeId ? ROUTES.espaceConsultant.demande(p.demandeId) : ROUTES.espaceConsultant.agenda('liste'))
}

/** Annule un rendez-vous : remboursé s'il est annulé par le consultant, ou par le client à temps. L'autre partie est prévenue. */
export async function annuler(r: RendezVous, par: 'client' | 'consultant', rembourse: boolean, motif = '') {
  await data.update('rendezVous', r.id, { statut: 'annule', annulePar: par, motifAnnulation: motif.trim() || undefined })
  if (r.paiementId && rembourse) await rembourser(r.paiementId)
  const f = fr()
  if (par === 'client') {
    const consultant = await compteDuConsultant(r.expertId)
    if (consultant) await prevenir(consultant.id, f('annuleTitre'), f('annuleParClient', { client: r.clientNom, titre: r.titre, quand: dateEtHeure(r.quand) }), ROUTES.espaceConsultant.rendezVous(r.id))
  } else {
    const client = (await data.list('comptes')).find((c) => c.id === r.clientCompteId)
    if (client) await prevenir(client.id, f('annuleTitre'), f('annuleParConsultant', { titre: r.titre, quand: dateEtHeure(r.quand), motif: motif.trim() }), mesConsultationsDe(client, 'rendez-vous', r.id))
  }
}

/** Le client reporte son rendez-vous sur un autre créneau libre ; le consultant est prévenu. */
export async function reporter(r: RendezVous, nouveau: string) {
  await data.update('rendezVous', r.id, { quand: nouveau })
  const consultant = await compteDuConsultant(r.expertId)
  if (consultant) await prevenir(consultant.id, fr()('reporteTitre'), fr()('reporteTexte', { client: r.clientNom, titre: r.titre, quand: dateEtHeure(nouveau) }), ROUTES.espaceConsultant.rendezVous(r.id))
}

/** Le consultant termine la consultation (salle) : le client pourra donner son avis. */
export async function terminer(r: RendezVous, notes?: string) {
  await data.update('rendezVous', r.id, { statut: 'termine', notes: notes?.trim() || r.notes })
  const client = (await data.list('comptes')).find((c) => c.id === r.clientCompteId)
  if (client) await prevenir(client.id, fr()('termineTitre'), fr()('termineTexte', { titre: r.titre }), mesConsultationsDe(client, 'rendez-vous', r.id))
}

/** L'avis du client après un rendez-vous terminé ou une mission terminée (`mission`) (note globale et commentaire) ; le consultant est prévenu. */
export async function donnerAvis(r: Pick<RendezVous, 'id' | 'expertId' | 'titre'> & { mission?: boolean }, auteur: { compteId: string; nom: string; avatar?: string }, note: number, texte: string) {
  const lien = r.mission ? { missionId: r.id } : { rendezVousId: r.id }
  const avis = await data.create('avisConsultants', { expertId: r.expertId, compteId: auteur.compteId, ...lien, nom: auteur.nom, avatar: auteur.avatar ?? '', note, texte: texte.trim(), service: r.titre, le: new Date().toISOString() }, 'avc')
  if (r.mission) await data.update('missions', r.id, { avisId: avis.id })
  else await data.update('rendezVous', r.id, { avisId: avis.id })
  const consultant = await compteDuConsultant(r.expertId)
  if (consultant) await prevenir(consultant.id, fr()('avisTitre'), fr()('avisTexte', { client: auteur.nom, note }), ROUTES.consultant(r.expertId, 'avis'))
}

/** La fin prévue d'un rendez-vous. */
export const finDe = (r: Pick<RendezVous, 'quand' | 'duree'>) => addMinutes(parseISO(r.quand), r.duree)
