import { useTranslation } from 'react-i18next'
import { useEnregistrements, useEntreprise, useEtablissements, useNotificationsCompte } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { useFavorites } from '@/shared/hooks/useFavorites'
import { ROUTES } from '@/shared/utils/routes'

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
  const enregistrees = useEnregistrements(account?.id)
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
    /** L'espace d'une organisation (école ou entreprise) : le raccourci de la colonne. */
    espace: estEntreprise ? ROUTES.entreprise.root : estEcole ? ROUTES.pro.root : undefined,
    nom: entreprise?.nom ?? account.name,
    photo: account.avatar || ecole?.vignette || ecole?.image || entreprise?.logo || undefined,
    role: ville ? `${role} · ${ville}` : role,
    // Un consultant n'a pas encore de profil à ouvrir (Consultation, lot suivant).
    profil: estConsultant ? undefined : estEntreprise ? ROUTES.entreprise.profil() : estEcole ? ROUTES.pro.profile() : ROUTES.profil,
    nbEnregistrees: enregistrees.length,
    nbFavoris: favorites.length,
    nbNonLues: notifications.filter((n) => !n.lu).length,
  }
}
