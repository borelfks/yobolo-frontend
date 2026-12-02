import { useCollection } from '@/data'
import { useRegionDeVille } from '@/modules/admin/utilisateurs/hooks/useComptes'
import { memeAuteur } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { useContenusDuSite } from '@/modules/admin/moderation/hooks/useContenusDuSite'
import { usePersonnes } from '@/modules/admin/hooks/usePersonnes'

/**
 * Tout ce que l'admin sait d'une personne physique : sa ligne (`personnes`),
 * son compte s'il a été créé par l'inscription (`comptes` : civilité, lieu…),
 * sa sanction (`statutsComptes`), ses avis et commentaires (tables de
 * modération, qu'on peut masquer), les signalements qui la visent et son
 * historique. `null` si elle n'existe pas.
 */
export function useFichePersonne(id: string) {
  const personnes = usePersonnes()
  const comptes = useCollection('comptes')
  const statuts = useCollection('statutsComptes')
  const site = useContenusDuSite()
  const historiques = useCollection('historiques')
  const departements = useCollection('departements')
  const arrondissements = useCollection('arrondissements')
  const regionDe = useRegionDeVille()

  const personne = personnes.find((p) => p.id === id)
  if (!personne) return null
  const compte = comptes.find((c) => c.id === id)
  // Ses avis et commentaires : écrits depuis son compte, ou signés de son nom (avis de départ).
  const deLui = (x: { auteurId?: string; vue: { auteur: string } }) => x.auteurId === id || memeAuteur(personne.nom, x.vue.auteur)
  return {
    personne,
    compte,
    region: compte?.region ?? regionDe(personne.ville),
    departement: departements.find((d) => d.id === compte?.departement)?.nom,
    arrondissement: arrondissements.find((a) => a.id === compte?.arrondissement)?.nom,
    sanction: statuts.find((s) => s.id === id && s.statut === 'Suspendu'),
    avis: site.avis.filter(deLui).map((a) => ({ ...a.vue, surEcole: a.cible.table === 'avisEtablissements' })),
    commentaires: site.commentaires.filter(deLui).map((c) => c.vue),
    signalements: site.signalements.filter((s) => s.auteurId === id || memeAuteur(personne.nom, s.auteur)),
    historique: historiques.filter((h) => h.compteId === id),
  }
}

export type FichePersonneDonnees = NonNullable<ReturnType<typeof useFichePersonne>>
