import { useCollection } from '@/data'
import type { Candidature } from '@/shared/types'
import { etatCandidature } from '@/shared/utils/entretiens'

/** L'état de chaque candidature, avec son entretien (entreprise, candidat, administration ; un seul calcul). */
export function useEtatCandidature() {
  const entretiens = useCollection('entretiens')
  return (c: Pick<Candidature, 'id' | 'statut'>) => etatCandidature(c, entretiens)
}
