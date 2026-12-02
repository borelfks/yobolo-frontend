import { useCollection } from '@/modules/admin/donnees'
import { useSuiviEtablissement } from '../../hooks/useSuiviEtablissement'
import { moyenne, nomCourtAutoEcole } from '../../utilisateursRegles'

/**
 * Tout ce que l'admin sait d'une auto-école : sa fiche (`autoEcoles`), ses
 * permis et leurs tarifs (`permis`), ses avis, photos et vidéos, puis son suivi
 * (statut, signalements, contenus, historique). `null` si elle n'existe pas.
 */
export function useFicheAutoEcole(id: string) {
  const autoEcoles = useCollection('autoEcoles')
  const permis = useCollection('permis')
  const avis = useCollection('avisAutoEcoles')
  const photos = useCollection('photosAutoEcole')
  const videos = useCollection('videos')
  const a = autoEcoles.find((x) => x.id === id)
  const suivi = useSuiviEtablissement({ id, nom: a?.nom ?? '', sigle: a ? nomCourtAutoEcole(a.nom) : undefined, departement: a?.departement })
  if (!a) return null
  const notes = avis.filter((x) => x.autoEcoleId === id).map((x) => x.note)
  return {
    a,
    suivi,
    nomCourt: nomCourtAutoEcole(a.nom),
    permis: [...a.permis].sort().flatMap((code) => permis.filter((p) => p.id === code)),
    avis: { total: notes.length, note: moyenne(notes) },
    photos: photos.filter((p) => p.autoEcoleId === id).map((p) => p.image),
    videos: videos.filter((v) => v.cible === 'auto-ecole' && v.cibleId === id),
  }
}

export type FicheAutoEcoleDonnees = NonNullable<ReturnType<typeof useFicheAutoEcole>>
