import { parseISO, subDays } from 'date-fns'
import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'
import type { AvisConsultant, DemandeConsultation, Expert, InscriptionFormation, Mission, PaiementConsultation, RendezVous, TypeClient } from '@/shared/types'
import { finSession } from '@/shared/utils/formations'
import { etapeAPayer } from '@/shared/utils/missions'
import { occupe } from '@/shared/utils/reservations'

/** Où en est un client (image du client) : une prestation en cours, actif (une activité sur 90 jours), ou inactif. */
export type StatutClient = 'enCours' | 'actif' | 'inactif'

/** Un client du consultant, rassemblé à partir de ses demandes, rendez-vous, missions, inscriptions à ses formations, paiements et avis. */
export type ClientConsultant = {
  compteId: string
  nom: string
  type: TypeClient
  ville?: string
  /** Sa photo (son compte) et sa civilité : sans photo, l'image par défaut. */
  photo?: string
  civilite?: string
  contact: { nom?: string; telephone?: string; email?: string }
  demandes: DemandeConsultation[]
  rendezVous: RendezVous[]
  missions: Mission[]
  /** Ses inscriptions aux sessions de ses formations (places payées). */
  inscriptions: InscriptionFormation[]
  paiements: PaiementConsultation[]
  avis: AvisConsultant[]
  paye: number
  aPayer: number
  enCours: boolean
  /** Sa dernière activité (demande, rendez-vous, mission, paiement). */
  derniere: string
  statut: StatutClient
}

/** Les clients du consultant : tous ceux qui l'ont consulté (demandes, rendez-vous, missions, inscriptions à ses formations), du plus actif au moins actif. */
export function useClientsConsultant(moi: Expert | undefined, maintenant: Date): ClientConsultant[] {
  const comptes = useCollection('comptes')
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === moi?.id)
  const missions = useCollection('missions').filter((m) => m.expertId === moi?.id)
  const demandes = useCollection('demandesConsultation').filter((d) => d.expertId === moi?.id)
  const paiements = useCollection('paiementsConsultation').filter((p) => p.expertId === moi?.id)
  const inscriptions = useCollection('inscriptionsFormation').filter((i) => i.expertId === moi?.id)
  const sessions = useCollection('sessionsFormation').filter((s) => s.expertId === moi?.id)
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === moi?.id)
  const par = new Map<string, ClientConsultant>()
  const ajouter = (compteId: string, nom: string, type: TypeClient) => {
    if (!par.has(compteId)) {
      const c = comptes.find((x) => x.id === compteId)
      par.set(compteId, {
        compteId, nom, type, ville: c?.ville, photo: c?.avatar || undefined, civilite: c?.civilite,
        contact: { nom: [c?.prenom, c?.nom].filter(Boolean).join(' ') || undefined, telephone: c?.telephone, email: c?.identifiant?.includes('@') ? c.identifiant : undefined },
        demandes: [], rendezVous: [], missions: [], inscriptions: [], paiements: [], avis: [], paye: 0, aPayer: 0, enCours: false, derniere: '', statut: 'inactif',
      })
    }
    return par.get(compteId)!
  }
  for (const d of demandes) ajouter(d.clientCompteId, d.clientNom, d.clientType).demandes.push(d)
  for (const r of rendezVous) ajouter(r.clientCompteId, r.clientNom, r.clientType).rendezVous.push(r)
  for (const m of missions) ajouter(m.clientCompteId, m.clientNom, m.clientType).missions.push(m)
  for (const i of inscriptions) ajouter(i.compteId, i.nom, i.clientType).inscriptions.push(i)
  // Une inscription dont la session n'est pas encore passée : une prestation en cours.
  const sessionAVenir = (i: InscriptionFormation) => { const s = sessions.find((x) => x.id === i.sessionId); return i.statut === 'inscrite' && !!s && s.statut !== 'annulee' && finSession(s) > maintenant }
  for (const p of paiements) par.get(p.clientCompteId)?.paiements.push(p)
  for (const a of avis) if (a.compteId) par.get(a.compteId)?.avis.push(a)
  const limite = subDays(maintenant, 90)
  for (const c of par.values()) {
    c.paye = c.paiements.filter((p) => p.statut === 'paye').reduce((n, p) => n + p.montant, 0)
    c.aPayer = c.rendezVous.filter((r) => r.statut === 'aPayer').reduce((n, r) => n + r.montant, 0) + c.missions.reduce((n, m) => n + (etapeAPayer(m)?.montant ?? 0), 0)
    c.enCours = c.rendezVous.some(occupe) || c.missions.some((m) => m.statut === 'enCours' || m.statut === 'aConfirmer' || m.statut === 'proposee') || c.inscriptions.some(sessionAVenir)
    c.derniere = [...c.demandes.map((x) => x.le), ...c.rendezVous.map((x) => x.quand), ...c.missions.map((x) => x.le), ...c.inscriptions.map((x) => x.le), ...c.paiements.map((x) => x.le)].sort().at(-1) ?? ''
    c.statut = c.enCours ? 'enCours' : c.derniere && parseISO(c.derniere) >= limite ? 'actif' : 'inactif'
  }
  return [...par.values()].sort((a, b) => Number(b.enCours) - Number(a.enCours) || b.derniere.localeCompare(a.derniere))
}
