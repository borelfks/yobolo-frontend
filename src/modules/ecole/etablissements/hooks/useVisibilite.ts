import { useParametres } from '@/data/hooks'

/** Ce qu'un établissement montre sur sa page publique. */
export type VisibiliteFiche = { contacts: boolean; adresse: boolean; avis: boolean }

/**
 * Ce que l'établissement a choisi de montrer sur sa page publique (espace pro
 * › Paramètres › Préférences › Visibilité) : contacts (téléphone, WhatsApp,
 * e-mail), adresse (et plan), avis (note et avis). Tout est visible par défaut.
 */
export function useVisibilite(etablissementId: string): VisibiliteFiche {
  const valeurs = useParametres(etablissementId)
  const visible = (cle: keyof VisibiliteFiche) => valeurs[`preferences.visibilite.${cle}`] !== false
  return { contacts: visible('contacts'), adresse: visible('adresse'), avis: visible('avis') }
}
