import { useCollection } from '@/modules/admin/donnees'

/** Les demandes d'assistance : à traiter (la plus ancienne d'abord) et traitées (la dernière réponse d'abord). */
export function useAssistance() {
  const demandes = useCollection('demandesAssistance')
  return {
    toutes: demandes,
    aTraiter: demandes.filter((d) => d.statut !== 'Traitée').sort((a, b) => a.envoyeeLe.localeCompare(b.envoyeeLe)),
    traitees: demandes.filter((d) => d.statut === 'Traitée').sort((a, b) => (b.reponse?.le ?? b.envoyeeLe).localeCompare(a.reponse?.le ?? a.envoyeeLe)),
  }
}
