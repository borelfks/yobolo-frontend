import { useCollection } from '@/modules/admin/donnees'
import { useModeration, type LigneModeration } from '@/modules/admin/moderation/hooks/useModeration'
import { cibleDuSignalement, cleCible, type Cible, type PublicationModeree, type SignalementTraite } from '@/modules/admin/moderation/moderationRegles'
import { compteDeLAuteur, type CompteAuteur } from '../signalementsRegles'

/** Un signalement, le contenu qu'il vise (s'il existe encore) et le compte de son auteur (s'il est retrouvé). */
export type LigneSignalement = {
  id: string
  s: SignalementTraite
  cible: Cible | null
  contenu: LigneModeration | null
  compte: CompteAuteur | null
}

/** Les signalements à traiter (dans l'ordre reçu) et traités (le plus récemment traité d'abord), calculés à partir des données. */
export function useSignalements() {
  const signalements = useCollection('signalements') as SignalementTraite[]
  const publications = useCollection('publications') as PublicationModeree[]
  const avis = useCollection('moderationAvis')
  const commentaires = useCollection('moderationCommentaires')
  const contenus = useCollection('contenusEcoles')
  const personnes = useCollection('personnes')
  const experts = useCollection('experts')
  const etablissements = useCollection('etablissements')
  const autoEcoles = useCollection('autoEcoles')
  const m = useModeration()

  const lignesModeration = new Map([...m.publications, ...m.avis, ...m.commentaires, ...m.contenus].map((l) => [cleCible(l.cible), l as LigneModeration]))
  const lignes: LigneSignalement[] = signalements.map((s) => {
    const cible = cibleDuSignalement(s, { publications, avis, commentaires, contenus })
    return { id: s.id, s, cible, contenu: cible ? (lignesModeration.get(cleCible(cible)) ?? null) : null, compte: compteDeLAuteur(s.auteur, { personnes, experts, etablissements, autoEcoles }) }
  })

  const aTraiter = lignes.filter((l) => l.s.statut === 'a-traiter')
  const traites = lignes
    .filter((l) => l.s.statut !== 'a-traiter')
    .map((l, i) => ({ l, i }))
    .sort((a, b) => (b.l.s.traiteLe ?? '').localeCompare(a.l.s.traiteLe ?? '') || a.i - b.i)
    .map(({ l }) => l)

  return { aTraiter, traites }
}
