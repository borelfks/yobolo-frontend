import { useCollection } from '@/data'
import { useSuiviEtablissement } from '@/modules/admin/utilisateurs/hooks/useSuiviEtablissement'
import { moyenne } from '@/modules/admin/utilisateurs/utilisateursRegles'

/**
 * Tout ce que l'admin sait d'une école (IPES, CFP, Autre) : sa fiche
 * (`etablissements`), ses formations, actualités, avis, vidéos et photos, puis
 * son suivi (statut, signalements, contenus, historique). `null` si elle n'existe pas.
 */
export function useFicheEcole(id: string) {
  const etablissements = useCollection('etablissements')
  const formations = useCollection('formations')
  const actualites = useCollection('actualites')
  const avis = useCollection('avisEtablissements')
  const medias = useCollection('medias')
  const e = etablissements.find((x) => x.id === id)
  const suivi = useSuiviEtablissement({ id, nom: e?.nom ?? '', sigle: e?.sigle, departement: e?.departement, arrondissement: e?.arrondissement })
  if (!e) return null
  const sesFormations = formations.filter((f) => f.etablissementId === id)
  const sesActualites = actualites.filter((a) => a.etablissementId === id)
  const sesAvis = avis.filter((a) => a.etablissementId === id)
  // Les photos et vidéos de sa galerie (Profil › Médias).
  const sesMedias = medias.filter((m) => m.etablissementId === id)
  const photos = sesMedias.filter((m) => !m.video).map((m) => m.src)
  const sesVideos = sesMedias.filter((m) => m.video)
  return {
    e,
    suivi,
    formations: { total: sesFormations.length, publiees: sesFormations.length },
    actualites: { total: sesActualites.length, publiees: sesActualites.filter((a) => a.statut === 'Publiée').length },
    avis: { total: sesAvis.length, note: moyenne(sesAvis.map((a) => a.note)), sansReponse: sesAvis.filter((a) => !a.reponse).length },
    photos,
    videos: sesVideos,
  }
}

export type FicheEcoleDonnees = NonNullable<ReturnType<typeof useFicheEcole>>
