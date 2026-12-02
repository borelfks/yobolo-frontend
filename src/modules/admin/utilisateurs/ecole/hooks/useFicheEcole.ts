import { useCollection } from '@/modules/admin/donnees'
import { useSuiviEtablissement } from '../../hooks/useSuiviEtablissement'
import { moyenne } from '../../utilisateursRegles'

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
  const videos = useCollection('videos')
  const e = etablissements.find((x) => x.id === id)
  const suivi = useSuiviEtablissement({ id, nom: e?.nom ?? '', sigle: e?.sigle, departement: e?.departement, arrondissement: e?.arrondissement })
  if (!e) return null
  const sesFormations = formations.filter((f) => f.etablissementId === id)
  const sesActualites = actualites.filter((a) => a.etablissementId === id)
  const sesAvis = avis.filter((a) => a.etablissementId === id)
  const sesVideos = videos.filter((v) => v.cible === 'etablissement' && v.cibleId === id)
  // Les photos de la fiche publique (bâtiment, carte, bannières…), sans le logo ni la couverture.
  const photos = [...new Set([e.photoFiche, e.image, e.vignette, e.banniere, e.bandeau, e.photoPreinscription].filter((x): x is string => !!x && x !== e.logo && x !== e.couverture))]
  return {
    e,
    suivi,
    formations: { total: sesFormations.length, publiees: sesFormations.filter((f) => f.statut === 'Publiée').length },
    actualites: { total: sesActualites.length, publiees: sesActualites.filter((a) => a.statut === 'Publiée').length },
    avis: { total: sesAvis.length, note: moyenne(sesAvis.map((a) => a.note)), sansReponse: sesAvis.filter((a) => !a.reponse).length },
    photos,
    videos: sesVideos,
  }
}

export type FicheEcoleDonnees = NonNullable<ReturnType<typeof useFicheEcole>>
