import { createContext, use, useState, type ReactNode } from 'react'
import { load, loadSession, save, saveSession } from '@/shared/utils/storage'
import { useCollectionWhenReady, useDataReady } from '@/data'
import type { Compte } from '@/shared/types'
import { useEtablissement, useFormationsOf } from '@/data/hooks'
import { accueilDuCompte, ROUTES } from '@/shared/utils/routes'

type SessionValue = {
  /** Le compte connecté (table `comptes`), ou null pour un visiteur. */
  account: Compte | null
  /** Faux tant que la base n'est pas chargée : on ne sait pas encore qui est connecté. */
  pret: boolean
  /** L'identifiant gardé dans le navigateur, connu avant que la base soit prête (null : visiteur). */
  compteId: string | null
  /** Ouvre la session d'un compte de la base (après vérification du mot de passe). `retenir` faux : la session s'arrête à la fermeture du navigateur. */
  signIn: (compte: Compte, retenir?: boolean) => void
  signOut: () => void
}

const SessionContext = createContext<SessionValue | null>(null)

const avecAccueil = (c: Compte | null): Compte | null => (c ? { ...c, home: accueilDuCompte(c) } : null)

/**
 * La session garde seulement l'identifiant du compte (clé `yibolo:compte`) ; le compte lui-même est lu dans la base.
 * « Se souvenir de moi » : dans le stockage local (reste après fermeture) ; sinon dans le stockage de la visite.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  // Première visite : visiteur non connecté (la landing montre « Se connecter »).
  const [compteId, setCompteId] = useState<string | null>(() => load<string | null>('compte', null) ?? loadSession<string | null>('compte', null))
  const comptes = useCollectionWhenReady('comptes')
  const pret = useDataReady()
  const value: SessionValue = {
    // Tous les comptes arrivent sur l'accueil connecté (une école ouvre son espace pro depuis le menu, décision du 2026-11-25) ; l'équipe YIBOLO, sur l'administration.
    account: avecAccueil(comptes.find((c) => c.id === compteId) ?? null),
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
    return { id: account.consultantId ?? account.id, genre: 'consultant' as const, parametres: (section?: string) => ROUTES.espaceConsultant.parametres(section), inviter: ROUTES.espaceConsultant.root, racine: ROUTES.espaceConsultant.root }
  return {
    id: entreprise ? (account?.entrepriseId ?? '') : ecole.id,
    genre: entreprise ? ('entreprise' as const) : ('ecole' as const),
    parametres: (section?: string) => (entreprise ? ROUTES.entreprise.parametres(section) : ROUTES.pro.settings(section)),
    inviter: entreprise ? ROUTES.entreprise.inviter : ROUTES.pro.inviteUser,
    racine: entreprise ? ROUTES.entreprise.root : ROUTES.pro.root,
  }
}
