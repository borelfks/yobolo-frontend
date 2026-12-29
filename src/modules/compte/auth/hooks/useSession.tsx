import { createContext, use, useState, type ReactNode } from 'react'
import { load, loadSession, save, saveSession } from '@/shared/utils/storage'
import { data, useCollectionWhenReady, useDataReady } from '@/data'
import type { Compte } from '@/shared/types'
import { useEtablissement, useFormationsOf } from '@/data/hooks'
import { accueilDuCompte, ROUTES } from '@/shared/utils/routes'
import { espacesDe, estSuspendu, organisationDe } from '@/modules/compte/auth/espaces'

type SessionValue = {
  /**
   * Le compte au nom duquel on agit : le compte connecté (personne, école,
   * entreprise, consultant), ou l'espace où une personne invitée est entrée ;
   * null pour un visiteur.
   */
  account: Compte | null
  /** Le compte connecté (avec ses propres identifiants), quel que soit l'espace actif. */
  personne: Compte | null
  /** Les espaces où la personne connectée est invitée (école, entreprise), sans son espace personnel. */
  espaces: Compte[]
  /** Ses espaces suspendus par YIBOLO : montrés dans « Mes espaces », on n'y entre plus. */
  suspendus: Compte[]
  /** Faux tant que la base n'est pas chargée : on ne sait pas encore qui est connecté. */
  pret: boolean
  /** L'identifiant gardé dans le navigateur, connu avant que la base soit prête (null : visiteur). */
  compteId: string | null
  /** Ouvre la session d'un compte de la base (après vérification du mot de passe). `retenir` faux : la session s'arrête à la fermeture du navigateur. */
  signIn: (compte: Compte, retenir?: boolean) => void
  signOut: () => void
  /** Passe dans un espace où la personne est invitée (son identifiant) ou revient à son espace personnel (null) ; elle le retrouve à sa prochaine connexion. */
  changerEspace: (espaceId: string | null) => Promise<void>
}

const SessionContext = createContext<SessionValue | null>(null)

// La première page : le tableau de bord d'un espace, l'accueil connecté d'une personne, l'administration pour l'équipe YIBOLO.
// La première page : l'accueil pour tous les comptes (école, entreprise, consultant compris, 2026-12-28), l'administration pour l'équipe YIBOLO.
const avecAccueil = (c: Compte | null): Compte | null => (c ? { ...c, home: accueilDuCompte(c) } : null)

/**
 * La session garde seulement l'identifiant du compte connecté (clé `yibolo:compte`) ; le compte est lu dans la base.
 * « Se souvenir de moi » : dans le stockage local (reste après fermeture) ; sinon dans le stockage de la visite.
 * Une personne invitée dans une école ou une entreprise : l'espace où elle est entrée est gardé sur elle
 * (`espaceActif`) ; un espace qu'elle n'atteint plus la ramène à son espace personnel.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  // Première visite : visiteur non connecté (la landing montre « Se connecter »).
  const [compteId, setCompteId] = useState<string | null>(() => load<string | null>('compte', null) ?? loadSession<string | null>('compte', null))
  const comptes = useCollectionWhenReady('comptes')
  const invitations = useCollectionWhenReady('utilisateurs')
  const statuts = useCollectionWhenReady('statutsComptes')
  const pret = useDataReady()
  const personne = comptes.find((c) => c.id === compteId) ?? null
  const tous = espacesDe(personne, comptes, invitations)
  const espaces = tous.filter((e) => !estSuspendu(e, statuts))
  const suspendus = tous.filter((e) => estSuspendu(e, statuts))
  const actif = espaces.find((e) => e.id === personne?.espaceActif) ?? personne
  const value: SessionValue = {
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
    /** Le compte de l'espace. */
    compteId: account?.id ?? '',
    genre: entreprise ? ('entreprise' as const) : ('ecole' as const),
    parametres: (section?: string) => (entreprise ? ROUTES.entreprise.parametres(section) : ROUTES.pro.settings(section)),
    inviter: entreprise ? ROUTES.entreprise.inviter : ROUTES.pro.inviteUser,
    racine: entreprise ? ROUTES.entreprise.root : ROUTES.pro.root,
  }
}
