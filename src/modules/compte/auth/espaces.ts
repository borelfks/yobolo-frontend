import type { Compte, StatutDeCompte, UtilisateurPro } from '@/shared/types'
import { ROUTES } from '@/shared/utils/routes'

/*
 * Un compte, un type (demande du client du 2026-12-26, comme avant le
 * 2026-12-14) : on choisit à l'inscription si l'on est une personne, une
 * école, une entreprise ou un consultant, et chaque compte se connecte avec
 * ses propres identifiants. Une école, une entreprise ou un consultant est un
 * « espace de travail » (son tableau de bord, son menu). Une personne peut
 * seulement être invitée dans une école ou une entreprise (Paramètres ›
 * Utilisateurs) : ces espaces paraissent dans ses « Mes espaces ».
 */

/** Passer d'un espace à l'autre (« Mes espaces », « Passer à … ? ») : pour le moment, grisé et non cliquable (demande du 2026-12-24). Mettre `true` pour le rouvrir. */
export const BASCULE_ESPACES_ACTIVE = false
/** Les genres d'espace de travail. */
export type GenreEspace = 'consultant' | 'ecole' | 'entreprise'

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

/** La page « Mes favoris » d'un compte : celle de son espace (école, entreprise, consultant), sinon celle de la personne. */
export function favorisDe(c: Pick<Compte, 'role'>): string {
  if (!estEspace(c)) return ROUTES.favorites
  const genre = genreEspace(c)
  return genre === 'consultant' ? ROUTES.espaceConsultant.favoris : genre === 'entreprise' ? ROUTES.entreprise.favoris : ROUTES.pro.favoris
}

/** L'organisation que porte un espace (établissement, entreprise, fiche du consultant). */
export const organisationDe = (c: Pick<Compte, 'ecoleId' | 'entrepriseId' | 'consultantId'>) => c.ecoleId ?? c.entrepriseId ?? c.consultantId

/** Suspendu par l'équipe YIBOLO : le compte lui-même ou l'organisation qu'il porte. */
export const estSuspendu = (c: Compte, statuts: StatutDeCompte[]) => statuts.some((s) => s.statut === 'Suspendu' && (s.id === c.id || s.id === organisationDe(c)))

/**
 * Les espaces où une personne est invitée par une école ou une entreprise
 * (Paramètres › Utilisateurs, invitation non désactivée). Un espace suspendu
 * par YIBOLO y reste (« Suspendu par YIBOLO ») : la session le met à part
 * (`suspendus`), on n'y entre plus.
 */
export function espacesDe(personne: Compte | null, comptes: Compte[], invitations: UtilisateurPro[]): Compte[] {
  if (!personne || personne.role !== 'utilisateur') return []
  const invites = invitations
    .filter((u) => u.compteId === personne.id && u.statut !== 'Inactif')
    .map((u) => comptes.find((c) => estEspace(c) && organisationDe(c) === u.etablissementId))
    .filter((c): c is Compte => !!c)
  return [...new Set(invites)]
}
