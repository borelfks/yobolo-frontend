import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'

/**
 * Les indicateurs d'un consultant (« Mon profil ») : les consultations et
 * missions réalisées, et la part de clients satisfaits (avis de 4 ou 5
 * étoiles ; sans avis : indéfinie). Calculés à partir des rendez-vous, des
 * missions et des avis.
 */
export function useIndicateurs(expertId?: string) {
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === expertId && !r.missionId && r.statut === 'termine')
  const missions = useCollection('missions').filter((m) => m.expertId === expertId && m.statut === 'terminee')
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === expertId)
  return {
    realisees: rendezVous.length + missions.length,
    satisfaits: avis.length ? Math.round((avis.filter((a) => a.note >= 4).length / avis.length) * 100) : undefined,
  }
}
