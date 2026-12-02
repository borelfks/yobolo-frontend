import { useCollection } from '@/modules/admin/donnees'
import { concerne, statutDe } from '../utilisateursRegles'

/**
 * Ce que l'admin suit d'un établissement ou d'une auto-école : statut et
 * sanction (`statutsComptes`), signalements qui le visent, contenus publiés à
 * modérer (`contenusEcoles`), historique (`historiques`), lieu officiel.
 */
export function useSuiviEtablissement(cible: { id: string; nom: string; sigle?: string; departement?: string; arrondissement?: string }) {
  const statuts = useCollection('statutsComptes')
  const signalements = useCollection('signalements')
  const contenus = useCollection('contenusEcoles')
  const historiques = useCollection('historiques')
  const comptes = useCollection('comptes')
  const departements = useCollection('departements')
  const arrondissements = useCollection('arrondissements')
  const sigle = cible.sigle && cible.sigle !== cible.nom ? cible.sigle : undefined
  return {
    statut: statutDe(statuts, cible.id),
    sanction: statuts.find((s) => s.id === cible.id && s.statut === 'Suspendu'),
    signalements: signalements.filter((s) => concerne(s, cible.nom, sigle)),
    contenus: contenus.filter((c) => c.etablissement === cible.nom),
    historique: historiques.filter((h) => h.compteId === cible.id),
    compte: comptes.find((c) => c.ecoleId === cible.id),
    departement: departements.find((d) => d.id === cible.departement)?.nom,
    arrondissement: arrondissements.find((a) => a.id === cible.arrondissement)?.nom,
  }
}

export type SuiviEtablissement = ReturnType<typeof useSuiviEtablissement>
