import { useCollection } from '@/data'
import { useSuiviEtablissement } from '@/modules/admin/utilisateurs/hooks/useSuiviEtablissement'
import { moyenne, nomCourtAutoEcole } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { useAutoEcoles } from '@/data/hooks'

/**
 * Tout ce que l'admin sait d'une auto-école : sa fiche (auto-écoles du site), ses
 * permis et leurs tarifs, ses avis, ses photos et vidéos (`medias`), puis son suivi
 * (statut, signalements, contenus, historique). `null` si elle n'existe pas.
 */
export function useFicheAutoEcole(id: string) {
  const autoEcoles = useAutoEcoles({ avecSuspendus: true })
  const permis = useCollection('permis')
  const avis = useCollection('avisAutoEcoles')
  const medias = useCollection('medias').filter((m) => m.etablissementId === id)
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
    photos: medias.filter((m) => !m.video).map((m) => m.src),
    videos: medias.filter((m) => m.video),
  }
}

export type FicheAutoEcoleDonnees = NonNullable<ReturnType<typeof useFicheAutoEcole>>
