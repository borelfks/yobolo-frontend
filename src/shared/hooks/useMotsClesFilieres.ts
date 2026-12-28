import { useTranslation } from 'react-i18next'
import { useNomenclature } from '@/data/hooks'
import { estActif } from '@/shared/utils/referentiels'
import type { MotCle } from '@/shared/utils/recherche'

/**
 * Les mots qui mènent à une filière dans une recherche (demande du
 * 2026-12-28) : ses spécialités, leurs options et son domaine, pris dans la
 * nomenclature des formations de l'admin (éléments actifs). On cherche
 * « Banque » : la liste propose « Gestion », et c'est la filière qui est choisie.
 * La filière se donne par son identifiant ou par son nom.
 */
export function useMotsClesFilieres() {
  const { t } = useTranslation()
  const nomenclature = useNomenclature().filter(estActif)
  return (idOuNom: string): MotCle[] => {
    const filiere = nomenclature.find((e) => e.niveau === 'filiere' && (e.id === idOuNom || e.nom === idOuNom))
    if (!filiere) return []
    const specialites = nomenclature.filter((e) => e.parentId === filiere.id)
    const options = nomenclature.filter((e) => specialites.some((s) => s.id === e.parentId))
    const domaine = nomenclature.find((e) => e.id === filiere.parentId)
    return [
      ...specialites.map((s) => ({ texte: s.nom, libelle: t('formulaire.motsCles.specialite', { nom: s.nom }) })),
      ...options.map((o) => ({ texte: o.nom, libelle: t('formulaire.motsCles.option', { nom: o.nom }) })),
      ...(domaine ? [{ texte: domaine.nom, libelle: t('formulaire.motsCles.domaine', { nom: domaine.nom }) }] : []),
    ]
  }
}
