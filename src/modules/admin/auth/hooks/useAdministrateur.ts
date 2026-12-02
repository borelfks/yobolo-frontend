import { useSyncExternalStore } from 'react'
import { useCollection } from '@/modules/admin/donnees'
import { abonnerSession, idSession } from '../session'

/** L'identifiant de l'administrateur connecté (ou null), mis à jour à la connexion et à la déconnexion. */
export function useIdSession() {
  return useSyncExternalStore(abonnerSession, idSession, idSession)
}

/**
 * L'administrateur connecté (lu dans la table `administrateurs`), avec ses
 * initiales et son prénom. `null` si personne n'est connecté.
 */
export function useAdministrateur() {
  const id = useIdSession()
  const administrateurs = useCollection('administrateurs')
  const a = administrateurs.find((x) => x.id === id)
  if (!a) return null
  const mots = a.nom.split(' ')
  return { ...a, prenom: mots[0] ?? a.nom, initiales: mots.map((m) => m[0]).join('').slice(0, 2).toUpperCase(), estSuper: a.role === 'super' }
}
