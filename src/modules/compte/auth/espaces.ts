import type { Compte, StatutDeCompte, UtilisateurPro } from '@/shared/types'
import { ROUTES } from '@/shared/utils/routes'

/*
 * Une personne et ses espaces (décision du 2026-12-14, comme yibolo-client
 * avant « un compte, un espace ») : tout le monde crée un compte de personne ;
 * on devient ensuite consultant, on crée une école ou une entreprise, et l'on
 * passe d'un espace à l'autre. Chaque espace reste un compte (table `comptes`) :
 * ce qu'il possède (favoris, candidatures, notifications…) porte son identifiant.
 */

/** Les genres d'espace qu'une personne peut créer, dans l'ordre du choix. */
export const GENRES_ESPACE = ['consultant', 'ecole', 'entreprise'] as const
/** « Créer un espace » ouvert ou non : pour le moment, grisé et non cliquable dans le menu du compte (demande du 2026-12-24). Mettre `true` pour le rouvrir. */
export const CREATION_ESPACES_ACTIVE = false
/** Passer d'un espace à l'autre (« Mes espaces », « Passer à … ? ») : pour le moment, grisé et non cliquable, même avec des espaces (demande du 2026-12-24). Mettre `true` pour le rouvrir. */
export const BASCULE_ESPACES_ACTIVE = false
export type GenreEspace = (typeof GENRES_ESPACE)[number]

/** Un compte qui est un espace (école, entreprise, consultant), et non une personne ou un membre de l'équipe YIBOLO. */
export const estEspace = (c: Pick<Compte, 'role'>) => c.role !== 'utilisateur' && c.role !== 'administrateur'

/** Le genre d'un espace. */
export const genreEspace = (c: Pick<Compte, 'role'>): GenreEspace => (c.role === 'consultant' ? 'consultant' : c.role === 'entreprise' ? 'entreprise' : 'ecole')

/** Le début des adresses d'un espace (son tableau de bord). */
export const racineEspace = (genre: GenreEspace) => (genre === 'consultant' ? ROUTES.espaceConsultant.root : genre === 'entreprise' ? ROUTES.entreprise.root : ROUTES.pro.root)

/** La première page d'un espace (son tableau de bord), ou l'accueil pour l'espace personnel. */
export function accueilEspace(c: Pick<Compte, 'role'> | null): string {
  if (!c || !estEspace(c)) return ROUTES.accueil
  return racineEspace(genreEspace(c))
}

/** L'organisation que porte un espace (établissement, entreprise, fiche du consultant). */
export const organisationDe = (c: Pick<Compte, 'ecoleId' | 'entrepriseId' | 'consultantId'>) => c.ecoleId ?? c.entrepriseId ?? c.consultantId

/** Suspendu par l'équipe YIBOLO : le compte lui-même ou l'organisation qu'il porte. */
export const estSuspendu = (c: Compte, statuts: StatutDeCompte[]) => statuts.some((s) => s.statut === 'Suspendu' && (s.id === c.id || s.id === organisationDe(c)))

/**
 * Les espaces où une personne entre : ceux qu'elle a créés, puis ceux où une
 * école ou une entreprise l'a invitée (Paramètres › Utilisateurs, invitation
 * non désactivée). Un espace suspendu par YIBOLO y reste (« Suspendu par
 * YIBOLO ») : la session le met à part (`suspendus`), on n'y entre plus.
 */
export function espacesDe(personne: Compte | null, comptes: Compte[], invitations: UtilisateurPro[]): Compte[] {
  if (!personne || personne.role !== 'utilisateur') return []
  const siens = comptes.filter((c) => c.proprietaireId === personne.id && estEspace(c))
  const invites = invitations
    .filter((u) => u.compteId === personne.id && u.statut !== 'Inactif')
    .map((u) => comptes.find((c) => estEspace(c) && organisationDe(c) === u.etablissementId))
    .filter((c): c is Compte => !!c && !siens.includes(c))
  return [...siens, ...invites]
}

/** La personne derrière un ancien identifiant gardé dans le navigateur (celui d'un espace, avant le 2026-12-14). */
export function personneDuCompte(c: Compte | undefined, comptes: Compte[]): Compte | undefined {
  if (!c || !estEspace(c)) return c
  return comptes.find((p) => p.id === c.proprietaireId)
}

/**
 * Les espaces qu'une personne peut encore créer : un de chaque type, comme
 * yibolo-client (« on ne propose que le manquant ») ; un espace suspendu compte.
 */
export const genresLibres = (personne: Compte | null, espaces: Compte[]): GenreEspace[] =>
  GENRES_ESPACE.filter((g) => !espaces.some((e) => e.proprietaireId === personne?.id && genreEspace(e) === g))
