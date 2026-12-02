import { useCollection } from '@/data'
import { normaliserIdentifiant } from '@/shared/utils/motDePasse'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { estAdministrateur, versAdministrateur } from '@/modules/admin/equipe/equipeMembres'

/**
 * L'administrateur connecté (le compte de la session, s'il est de l'équipe
 * YIBOLO), avec ses initiales et son prénom. `null` sinon.
 */
export function useAdministrateur() {
  const { account } = useSession()
  if (!account || !estAdministrateur(account)) return null
  const a = versAdministrateur(account)
  const mots = a.nom.split(' ')
  return { ...a, prenom: mots[0] ?? a.nom, initiales: mots.map((m) => m[0]).join('').slice(0, 2).toUpperCase(), estSuper: a.role === 'super' }
}

/** Tous les membres de l'équipe YIBOLO (comptes de rôle « administrateur »). */
export function useAdministrateurs() {
  return useCollection('comptes').filter(estAdministrateur).map(versAdministrateur)
}

/** Un e-mail déjà pris par un autre compte du site (équipe ou non). */
export function useEmailPris() {
  const comptes = useCollection('comptes')
  return (email: string, sauf?: string) => comptes.some((c) => c.id !== sauf && normaliserIdentifiant(c.identifiant) === normaliserIdentifiant(email))
}
