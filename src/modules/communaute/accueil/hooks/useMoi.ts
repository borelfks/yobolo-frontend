import { useTranslation } from 'react-i18next'
import { useEnregistrements, useEntreprise, useEtablissements, useNotificationsCompte } from '@/data/hooks'
import { usePublicationsDuFil } from '@/modules/communaute/accueil/hooks/useFilDAccueil'
import { favorisDe } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { useFavorites } from '@/shared/hooks/useFavorites'
import { ROUTES } from '@/shared/utils/routes'
import { imageParDefaut, photoDePersonne } from '@/shared/utils/photos'

/**
 * Le compte connecté, tel que la colonne de gauche de l'accueil le montre :
 * photo, nom, ligne de rôle (« Personne physique · Yaoundé », « École – IPES ·
 * Yaoundé », « Entreprise · Douala »), page du profil, et les chiffres des raccourcis (enregistrées,
 * favoris, notifications non lues), tous lus dans la base.
 */
export function useMoi() {
  const { t } = useTranslation('accueil')
  const { account } = useSession()
  const etablissements = useEtablissements()
  const entreprise = useEntreprise(account?.entrepriseId)
  // Les enregistrées encore lisibles (une publication supprimée, masquée ou d'un consultant suspendu ne compte plus).
  const { publications } = usePublicationsDuFil()
  const enregistrees = useEnregistrements(account?.id).filter((e) => publications.some((p) => p.id === e.publicationId))
  const notifications = useNotificationsCompte(account?.id)
  const { favorites } = useFavorites()
  if (!account) return null

  const ecole = account.ecoleId ? etablissements.find((e) => e.id === account.ecoleId) : undefined
  const estEntreprise = account.role === 'entreprise'
  const estConsultant = account.role === 'consultant'
  const estEcole = account.role !== 'utilisateur' && !estEntreprise && !estConsultant
  // Un consultant : son titre professionnel, saisi à l'inscription
  const role = estEntreprise ? t('auteur.entreprise') : estConsultant ? account.titre || t('auteur.consultant') : estEcole ? t('auteur.roleEcole', { type: ecole?.type ?? 'IPES' }) : t('auteur.personne')
  const ville = ecole?.ville ?? entreprise?.ville ?? account.ville
  return {
    id: account.id,
    estEcole,
    estConsultant,
    /** L'espace d'une école, d'une entreprise ou d'un consultant : le raccourci de la colonne. */
    espace: estEntreprise ? ROUTES.entreprise.root : estConsultant ? ROUTES.espaceConsultant.root : estEcole ? ROUTES.pro.root : undefined,
    nom: entreprise?.nom ?? account.name,
    // Sans photo ni logo : l'image par défaut (silhouette selon la civilité, école, entreprise).
    photo: account.avatar || ecole?.vignette || ecole?.image || entreprise?.logo || (estEntreprise ? imageParDefaut('entreprise') : estEcole ? imageParDefaut('ecole') : photoDePersonne(undefined, account.civilite)),
    role: ville ? `${role} · ${ville}` : role,
    // Un consultant : sa page publique (son aperçu).
    profil: estConsultant ? (account.consultantId ? ROUTES.consultant(account.consultantId) : undefined) : estEntreprise ? ROUTES.entreprise.profil() : estEcole ? ROUTES.pro.profile() : ROUTES.profil,
    /** « Mes favoris » : ceux de la personne, ou ceux de son espace. */
    favoris: favorisDe(account),
    nbEnregistrees: enregistrees.length,
    nbFavoris: favorites.length,
    nbNonLues: notifications.filter((n) => !n.lu).length,
  }
}
