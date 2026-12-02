import { useCollection } from '@/modules/admin/donnees'
import { useRegionDeVille } from '../../hooks/useComptes'
import { memeAuteur } from '../../utilisateursRegles'

/**
 * Tout ce que l'admin sait d'une personne physique : sa ligne (`personnes`),
 * son compte s'il a été créé par l'inscription (`comptes` : civilité, lieu…),
 * sa sanction (`statutsComptes`), ses avis et commentaires (tables de
 * modération, qu'on peut masquer), les signalements qui la visent et son
 * historique. `null` si elle n'existe pas.
 */
export function useFichePersonne(id: string) {
  const personnes = useCollection('personnes')
  const comptes = useCollection('comptes')
  const statuts = useCollection('statutsComptes')
  const avis = useCollection('moderationAvis')
  const commentaires = useCollection('moderationCommentaires')
  const signalements = useCollection('signalements')
  const historiques = useCollection('historiques')
  const etablissements = useCollection('etablissements')
  const departements = useCollection('departements')
  const arrondissements = useCollection('arrondissements')
  const regionDe = useRegionDeVille()

  const personne = personnes.find((p) => p.id === id)
  if (!personne) return null
  const compte = comptes.find((c) => c.role === 'utilisateur' && c.name === personne.nom)
  const sesAvis = avis.filter((a) => memeAuteur(personne.nom, a.auteur))
  return {
    personne,
    compte,
    region: compte?.region ?? regionDe(personne.ville),
    departement: departements.find((d) => d.id === compte?.departement)?.nom,
    arrondissement: arrondissements.find((a) => a.id === compte?.arrondissement)?.nom,
    sanction: statuts.find((s) => s.id === id && s.statut === 'Suspendu'),
    avis: sesAvis.map((a) => ({ ...a, surEcole: etablissements.some((e) => e.nom === a.cible) })),
    commentaires: commentaires.filter((c) => memeAuteur(personne.nom, c.auteur)),
    signalements: signalements.filter((s) => memeAuteur(personne.nom, s.auteur)),
    historique: historiques.filter((h) => h.compteId === id),
  }
}

export type FichePersonneDonnees = NonNullable<ReturnType<typeof useFichePersonne>>
