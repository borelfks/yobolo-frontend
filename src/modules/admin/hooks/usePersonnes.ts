import { dateDeCreation, useCollection } from '@/data'
import type { Personne } from '@/shared/types'
import { jourISO } from '@/shared/utils/dates'

/**
 * Les personnes physiques inscrites, telles que l'administration les liste :
 * les comptes du site de rôle « utilisateur », avec leur statut (suspension
 * posée par l'équipe dans `statutsComptes`).
 */
export function usePersonnes(): Personne[] {
  const comptes = useCollection('comptes')
  const statuts = useCollection('statutsComptes')
  return comptes
    .filter((c) => c.role === 'utilisateur')
    .map((c) => {
      const cree = dateDeCreation(c.id)
      return {
        id: c.id,
        nom: c.name,
        telephone: c.telephone,
        ville: c.ville ?? '',
        inscritLe: c.inscritLe ?? (cree ? jourISO(cree) : ''),
        statut: statuts.find((s) => s.id === c.id)?.statut ?? 'Actif',
        derniereActivite: c.derniereActivite ?? c.inscritLe ?? (cree ? jourISO(cree) : ''),
      }
    })
}
