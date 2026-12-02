import { useCollection } from '@/data'
import { statutDe } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { useContenusDuSite } from '@/modules/admin/moderation/hooks/useContenusDuSite'
import { cleCible } from '@/modules/admin/moderation/moderationRegles'

/**
 * Ce que l'admin suit d'un établissement ou d'une auto-école : statut et
 * sanction (`statutsComptes`), signalements qui le visent, contenus publiés à
 * modérer (`contenusEcoles`), historique (`historiques`), lieu officiel.
 */
export function useSuiviEtablissement(cible: { id: string; nom: string; sigle?: string; departement?: string; arrondissement?: string }) {
  const statuts = useCollection('statutsComptes')
  const site = useContenusDuSite()
  // Ce qui lui appartient : ses contenus, les avis sur lui ; les signalements qui les visent ou qui visent ce qu'il a écrit.
  const siens = new Set([...site.contenus, ...site.avis].filter((c) => c.etablissementId === cible.id).map((c) => cleCible(c.cible)))
  const historiques = useCollection('historiques')
  const comptes = useCollection('comptes')
  const departements = useCollection('departements')
  const arrondissements = useCollection('arrondissements')
  return {
    statut: statutDe(statuts, cible.id),
    sanction: statuts.find((s) => s.id === cible.id && s.statut === 'Suspendu'),
    signalements: site.signalements.filter((s) => s.auteurId === cible.id || (s.cible && siens.has(cleCible(s.cible)))),
    contenus: site.contenus.filter((c) => c.etablissementId === cible.id).map((c) => c.vue),
    historique: historiques.filter((h) => h.compteId === cible.id),
    compte: comptes.find((c) => c.ecoleId === cible.id),
    departement: departements.find((d) => d.id === cible.departement)?.nom,
    arrondissement: arrondissements.find((a) => a.id === cible.arrondissement)?.nom,
  }
}

export type SuiviEtablissement = ReturnType<typeof useSuiviEtablissement>
