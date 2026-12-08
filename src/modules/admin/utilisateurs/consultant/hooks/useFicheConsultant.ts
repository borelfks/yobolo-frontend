import { useCollection } from '@/data'
import { statutDe } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { useContenusDuSite } from '@/modules/admin/moderation/hooks/useContenusDuSite'
import { nomsDesDomaines, useLectures } from '@/data/hooks'
import { nombreDeVues } from '@/shared/utils/publications'

/**
 * Tout ce que l'admin sait d'un consultant (expert) : sa fiche (`experts`),
 * son domaine, ses publications (lectures, j'aime, sujets), les signalements
 * qui le visent, sa sanction et son historique. `null` s'il n'existe pas.
 */
export function useFicheConsultant(id: string) {
  const experts = useCollection('experts')
  const domaines = useCollection('domainesExpertise')
  const publications = useCollection('publications')
  const lectures = useLectures()
  const sujets = useCollection('sujetsPublication')
  const signalements = useContenusDuSite().signalements
  const statuts = useCollection('statutsComptes')
  const historiques = useCollection('historiques')
  const x = experts.find((e) => e.id === id)
  if (!x) return null
  const sesPublications = publications.filter((p) => p.auteurType === 'expert' && p.auteurId === id).sort((a, b) => b.publieeLe.localeCompare(a.publieeLe))
  const nomSujet = (cle: string) => sujets.find((k) => k.id === cle)?.nom ?? cle
  const sesSujets = [...new Set(sesPublications.flatMap((p) => p.sujets))].map(nomSujet)
  return {
    x,
    domaine: nomsDesDomaines(domaines, x.domaines).join(', ') || undefined,
    publications: sesPublications,
    sujets: sesSujets,
    nomSujet,
    lectures: sesPublications.reduce((s, p) => s + nombreDeVues(p, lectures), 0),
    jaimes: sesPublications.reduce((s, p) => s + p.jaimes, 0),
    signalements: signalements.filter((s) => s.auteur === x.nom),
    statut: statutDe(statuts, id),
    sanction: statuts.find((s) => s.id === id && s.statut === 'Suspendu'),
    historique: historiques.filter((h) => h.compteId === id),
  }
}

export type FicheConsultantDonnees = NonNullable<ReturnType<typeof useFicheConsultant>>
