import { useModeration, type LigneModeration } from '@/modules/admin/moderation/hooks/useModeration'
import { useContenusDuSite } from '@/modules/admin/moderation/hooks/useContenusDuSite'
import { cleCible, type Cible, type SignalementTraite } from '@/modules/admin/moderation/moderationRegles'
import type { CompteAuteur } from '@/modules/admin/signalements/signalementsRegles'

/** Un signalement, le contenu qu'il vise (s'il existe encore) et le compte de son auteur (s'il est retrouvé). */
export type LigneSignalement = {
  id: string
  s: SignalementTraite
  cible: Cible | null
  contenu: LigneModeration | null
  compte: CompteAuteur | null
}

/**
 * Les signalements reçus sur le site (publications, commentaires, avis), à
 * traiter (dans l'ordre reçu) et traités (le plus récemment traité d'abord).
 */
export function useSignalements() {
  const { signalements } = useContenusDuSite()
  const m = useModeration()

  const lignesModeration = new Map([...m.publications, ...m.avis, ...m.commentaires, ...m.contenus].map((l) => [cleCible(l.cible), l as LigneModeration]))
  const lignes: LigneSignalement[] = signalements.map((s) => ({
    id: s.id,
    s,
    cible: s.cible,
    contenu: s.cible ? (lignesModeration.get(cleCible(s.cible)) ?? null) : null,
    compte: s.auteurId ? { id: s.auteurId } : null,
  }))

  const aTraiter = lignes.filter((l) => l.s.statut === 'a-traiter')
  const traites = lignes
    .filter((l) => l.s.statut !== 'a-traiter')
    .map((l, i) => ({ l, i }))
    .sort((a, b) => (b.l.s.traiteLe ?? '').localeCompare(a.l.s.traiteLe ?? '') || a.i - b.i)
    .map(({ l }) => l)

  return { aTraiter, traites }
}
