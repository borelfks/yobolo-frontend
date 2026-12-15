import type { PaiementConsultation, RendezVous, ServiceConsultant } from '@/shared/types'

/** Les parts des revenus du consultant (images du client : « Répartition des revenus »). */
export const PARTS_REVENUS = ['consultation', 'formation', 'pack', 'mission'] as const
export type PartRevenus = (typeof PARTS_REVENUS)[number]

/**
 * La répartition des revenus nets (montant moins la part de YIBOLO) des paiements reçus :
 * consultations, formations (séminaires, conférences, ateliers), packs, missions.
 * Revenus & Paiements et Statistiques, un seul calcul.
 */
export function repartitionDesRevenus(paiements: PaiementConsultation[], rendezVous: RendezVous[], services: ServiceConsultant[]): Record<PartRevenus, number> {
  const typeDe = (p: PaiementConsultation) => services.find((s) => s.id === rendezVous.find((r) => r.id === p.rendezVousId)?.serviceId)?.type
  const parts: Record<PartRevenus, number> = { consultation: 0, formation: 0, pack: 0, mission: 0 }
  for (const p of paiements) {
    if (p.statut !== 'paye') continue
    // Une place à une session de formation compte dans les formations.
    const part: PartRevenus | undefined = p.missionId ? 'mission' : p.inscriptionId ? 'formation' : typeDe(p)
    if (part) parts[part] += p.montant - p.commission
  }
  return parts
}
