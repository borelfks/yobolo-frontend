import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import type { MotCle } from '@/shared/utils/recherche'

/**
 * Les mots qui mènent à un domaine d'activité dans une recherche, comme pour
 * une filière (demande du 2026-12-28) : ses métiers et mots liés, tenus par
 * l'admin (Référentiels › Domaines d'activité). On cherche « Comptable » : la
 * liste propose « Comptabilité », et c'est le domaine qui est choisi. Le
 * domaine se donne par son identifiant ou par son nom.
 */
export function useMotsClesDomaines() {
  const { t } = useTranslation()
  const domaines = useCollection('domainesExpertise')
  return (idOuNom: string): MotCle[] => (domaines.find((d) => d.id === idOuNom || d.nom === idOuNom)?.motsCles ?? []).map((m) => ({ texte: m, libelle: t('formulaire.motsCles.lie', { nom: m }) }))
}
