import { createContext, use, useState, type ReactNode } from 'react'
import { load, loadSession, save, saveSession } from '@/shared/utils/storage'
import { data, useCollectionWhenReady, useDataReady } from '@/data'
import type { Compte } from '@/shared/types'
import { useEtablissement, useFormationsOf } from '@/data/hooks'
import { accueilDuCompte, ROUTES } from '@/shared/utils/routes'
import { accueilEspace, espacesDe, estEspace, estSuspendu, organisationDe, personneDuCompte } from '@/modules/compte/auth/espaces'

type SessionValue = {
  /**
   * Le compte au nom duquel on agit : l'espace actif (école, entreprise,
   * consultant) ou la personne elle-même ; null pour un visiteur.
   */
  account: Compte | null
  /** La personne connectée (ou le membre de l'équipe YIBOLO), quel que soit l'espace actif. */
  personne: Compte | null
  /** Les espaces où la personne entre (créés par elle ou où elle est invitée), sans son espace personnel. */
  espaces: Compte[]
  /** Ses espaces suspendus par YIBOLO : montrés dans « Mes espaces », on n'y entre plus. */
  suspendus: Compte[]
  /** Faux tant que la base n'est pas chargée : on ne sait pas encore qui est connecté. */
  pret: boolean
  /** L'identifiant gardé dans le navigateur, connu avant que la base soit prête (null : visiteur). */
  compteId: string | null
  /** Ouvre la session d'une personne de la base (après vérification du mot de passe). `retenir` faux : la session s'arrête à la fermeture du navigateur. */
  signIn: (compte: Compte, retenir?: boolean) => void
  signOut: () => void
  /** Passe dans un espace (son identifiant) ou revient à l'espace personnel (null) ; la personne le retrouve à sa prochaine connexion. */
  changerEspace: (espaceId: string | null) => Promise<void>
}

const SessionContext = createContext<SessionValue | null>(null)

// La première page : le tableau de bord d'un espace, l'accueil connecté d'une personne, l'administration pour l'équipe YIBOLO.
const avecAccueil = (c: Compte | null): Compte | null => (c ? { ...c, home: estEspace(c) ? accueilEspace(c) : accueilDuCompte(c) } : null)

/**
 * La session garde seulement l'identifiant de la personne (clé `yibolo:compte`) ; le compte est lu dans la base.
 * « Se souvenir de moi » : dans le stockage local (reste après fermeture) ; sinon dans le stockage de la visite.
 * L'espace actif est gardé sur la personne (`espaceActif`) : un espace qu'elle n'atteint plus la ramène à son espace personnel.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  // Première visite : visiteur non connecté (la landing montre « Se connecter »).
  const [compteId, setCompteId] = useState<string | null>(() => load<string | null>('compte', null) ?? loadSession<string | null>('compte', null))
  const comptes = useCollectionWhenReady('comptes')
  const invitations = useCollectionWhenReady('utilisateurs')
  const statuts = useCollectionWhenReady('statutsComptes')
  const pret = useDataReady()
  // Un ancien identifiant gardé (celui d'un espace, avant le 2026-12-14) ouvre la personne qui le possède.
  const personne = personneDuCompte(
    comptes.find((c) => c.id === compteId),
    comptes,
  ) ?? null
  const tous = espacesDe(personne, comptes, invitations)
  const espaces = tous.filter((e) => !estSuspendu(e, statuts))
  const suspendus = tous.filter((e) => estSuspendu(e, statuts))
  const actif = espaces.find((e) => e.id === personne?.espaceActif) ?? personne
  const value: SessionValue = {
    // Tous les comptes arrivent sur l'accueil connecté (une école ouvre son espace pro depuis le menu, décision du 2026-11-25) ; l'équipe YIBOLO, sur l'administration.
    account: avecAccueil(actif),
    personne,
    espaces,
    suspendus,
    pret,
    compteId,
    signIn: (compte, retenir = true) => {
      setCompteId(compte.id)
      save('compte', retenir ? compte.id : null)
      saveSession('compte', retenir ? null : compte.id)
    },
    signOut: () => {
      setCompteId(null)
      save('compte', null)
      saveSession('compte', null)
    },
    changerEspace: async (espaceId) => {
      if (!personne) return
      await data.update('comptes', personne.id, { espaceActif: espaceId ?? '' })
      // Une invitation encore « En attente » est acceptée quand la personne entre pour la première fois.
      const espace = espaces.find((e) => e.id === espaceId)
      const invitation = espace && invitations.find((u) => u.compteId === personne.id && u.etablissementId === organisationDe(espace) && u.statut === 'En attente')
      if (invitation) await data.update('utilisateurs', invitation.id, { statut: 'Actif' })
    },
  }
  return <SessionContext value={value}>{children}</SessionContext>
}

export function useSession() {
  const ctx = use(SessionContext)
  if (!ctx) throw new Error('useSession hors de SessionProvider')
  return ctx
}

/** L'établissement de l'espace pro : celui du compte connecté. */
export function useMonEcole() {
  const { account } = useSession()
  const ecole = useEtablissement(account?.ecoleId)
  return { ecole, formations: useFormationsOf(ecole.id) }
}

/**
 * L'organisation dont le compte gère l'espace : son école, son entreprise ou sa fiche de consultant.
 * Les paramètres de l'espace (réglages, utilisateurs, invitation) sont les
 * mêmes pour les deux ; seuls l'identifiant, les adresses et les rôles changent.
 */
export function useOrganisation() {
  const { account } = useSession()
  const { ecole } = useMonEcole()
  const entreprise = account?.role === 'entreprise'
  // Un consultant n'a ni école ni entreprise : ses réglages (sécurité) sont rangés sous sa fiche.
  if (account?.role === 'consultant')
    return { id: account.consultantId ?? account.id, compteId: account.id, genre: 'consultant' as const, parametres: (section?: string) => ROUTES.espaceConsultant.parametres(section), inviter: ROUTES.espaceConsultant.root, racine: ROUTES.espaceConsultant.root }
  return {
    id: entreprise ? (account?.entrepriseId ?? '') : ecole.id,
    /** Le compte de l'espace (sa propriétaire : `proprietaireId`). */
    compteId: account?.id ?? '',
    genre: entreprise ? ('entreprise' as const) : ('ecole' as const),
    parametres: (section?: string) => (entreprise ? ROUTES.entreprise.parametres(section) : ROUTES.pro.settings(section)),
    inviter: entreprise ? ROUTES.entreprise.inviter : ROUTES.pro.inviteUser,
    racine: entreprise ? ROUTES.entreprise.root : ROUTES.pro.root,
  }
}
