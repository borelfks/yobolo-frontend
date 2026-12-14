import { useTranslation } from 'react-i18next'
import { useComptes, useDomainesExpertise, useExperts } from '@/data/hooks'
import { ligneExpert } from '@/modules/communaute/accueil/accueilFil'
import { imageParDefaut, photoDePersonne } from '@/shared/utils/photos'

/**
 * Qui a écrit (une publication, un commentaire) : un expert (table `experts`)
 * ou un compte (table `comptes`). `role` : la ligne sous le nom, « Éducation ·
 * Yaoundé » pour un expert, « Personne physique · Yaoundé » pour une personne.
 */
export function useAuteurs() {
  const { t } = useTranslation('accueil')
  const experts = useExperts()
  const domaines = useDomainesExpertise()
  const comptes = useComptes()

  return (id: string, repli?: { nom: string; photo?: string }): { nom: string; photo?: string; role: string } => {
    const expert = experts.find((e) => e.id === id)
    if (expert) return { nom: expert.nom, photo: photoDePersonne(expert.photo, expert.civilite), role: ligneExpert(expert, domaines) }
    const compte = comptes.find((c) => c.id === id)
    // Un consultant qui écrit avec son compte : la ligne de sa fiche d'expert (titre professionnel, ville)
    const fiche = compte?.consultantId ? experts.find((e) => e.id === compte.consultantId) : undefined
    if (compte && fiche) return { nom: compte.name, photo: photoDePersonne(compte.avatar || fiche.photo, compte.civilite ?? fiche.civilite), role: ligneExpert(fiche, domaines) }
    const role = compte?.role === 'utilisateur' ? t('auteur.personne') : compte?.role === 'consultant' ? t('auteur.consultant') : compte?.role === 'entreprise' ? t('auteur.entreprise') : t('auteur.ecole')
    return {
      nom: compte?.name ?? repli?.nom ?? t('auteur.inconnu'),
      // Sans photo : la silhouette selon la civilité, ou le pictogramme d'une école ou d'une entreprise.
      photo: compte
        ? compte.avatar || (compte.role === 'entreprise' ? imageParDefaut('entreprise') : compte.role === 'utilisateur' || compte.role === 'consultant' ? photoDePersonne(undefined, compte.civilite) : imageParDefaut('ecole'))
        : repli?.photo,
      role: compte?.ville ? `${role} · ${compte.ville}` : role,
    }
  }
}
