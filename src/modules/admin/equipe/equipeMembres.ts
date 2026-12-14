import { data } from '@/data'
import type { Compte } from '@/shared/types'
import type { Administrateur } from '@/shared/types'

/*
 * L'équipe YIBOLO : des comptes de la table `comptes` (rôle « administrateur »),
 * qui se connectent comme tout le monde (/connexion). Leur place dans l'équipe
 * (rôle, statut, réglages) est le champ `equipe` du compte ; l'administration
 * les lit sous la forme `Administrateur`.
 */

/** Un compte de l'équipe YIBOLO. */
export const estAdministrateur = (c: Compte) => c.role === 'administrateur'

/** Le compte, tel que l'administration l'affiche. */
export function versAdministrateur(c: Compte): Administrateur {
  const e = c.equipe ?? { role: 'admin', statut: 'Actif', derniereConnexion: '—' }
  return {
    id: c.id,
    nom: c.name,
    email: c.identifiant,
    telephone: c.telephone,
    photo: c.avatar || undefined,
    motDePasse: c.motDePasse ?? { sel: '', hash: '' },
    role: e.role,
    statut: e.statut,
    derniereConnexion: e.derniereConnexion,
    doubleAuthentification: e.doubleAuthentification,
    notifications: e.notifications,
    preferences: e.preferences,
    activiteSecurite: e.activiteSecurite,
  }
}

/** Les champs du compte d'un administrateur. */
function champsDuCompte(a: Omit<Administrateur, 'id'>) {
  return {
    name: a.nom,
    identifiant: a.email,
    telephone: a.telephone,
    avatar: a.photo ?? '',
    motDePasse: a.motDePasse,
    equipe: {
      role: a.role,
      statut: a.statut,
      derniereConnexion: a.derniereConnexion,
      doubleAuthentification: a.doubleAuthentification,
      notifications: a.notifications,
      preferences: a.preferences,
      activiteSecurite: a.activiteSecurite,
    },
  }
}

/** Modifie un membre de l'équipe (son compte). */
export async function majAdministrateur(a: Administrateur, champs: Partial<Omit<Administrateur, 'id'>>) {
  await data.update('comptes', a.id, champsDuCompte({ ...a, ...champs }))
}

/** Invite un membre : un compte de rôle « administrateur », qui choisira son mot de passe en suivant le lien reçu. */
export async function creerAdministrateur(a: Omit<Administrateur, 'id'>) {
  await data.create('comptes', { ...champsDuCompte(a), role: 'administrateur', subtitle: 'Administrateur', home: '/admin', statut: 'Validé' }, 'compte')
}

/** Retire un membre de l'équipe (son compte). */
export async function retirerAdministrateur(a: Administrateur) {
  await data.remove('comptes', a.id)
}
