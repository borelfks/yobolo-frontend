import { useCollection } from '@/data'
import type { AvisAModerer, CommentaireAModerer, ContenuEcole, StatutModeration } from '@/shared/types'
import { cleCible, couper, ilYA, libelleMotif, titrePublication, type Cible, type SignalementTraite, type SourceSignalement } from '@/modules/admin/moderation/moderationRegles'

/** Un contenu modérable du site : la vue affichée, le contenu visé, son auteur et son établissement (contenus d'école). */
export type Contenu<V> = { cible: Cible; vue: V; auteurId?: string; etablissementId?: string }

/**
 * Ce que l'équipe YIBOLO modère, lu dans les tables du site (une seule base) :
 * les avis, les commentaires, les contenus des écoles (actualités, documents,
 * photos et vidéos), leur statut (`moderations`) et les signalements reçus,
 * regroupés par contenu.
 */
export function useContenusDuSite() {
  const masques = new Set(useCollection('moderations').map((m) => m.id))
  const statut = (c: Cible, feminin = false): StatutModeration => (masques.has(cleCible(c)) ? (feminin ? 'Masquée' : 'Masqué') : 'Visible')
  const etablissements = useCollection('etablissements')
  const nomEtab = (id: string) => etablissements.find((e) => e.id === id)?.nom ?? '—'
  const publications = useCollection('publications')
  const experts = useCollection('experts')
  const comptes = useCollection('comptes')
  const commentaires = useCollection('commentaires')
  const avisEtab = useCollection('avisEtablissements')
  const avisAuto = useCollection('avisAutoEcoles')
  const actualites = useCollection('actualites')
  const documents = useCollection('documents')
  const medias = useCollection('medias')
  const rubriques = useCollection('rubriquesGalerie')
  const signalements = useCollection('signalements')
  const signalementsAvis = useCollection('signalementsAvis')

  const auteurPublication = (auteurType: string, auteurId: string) =>
    auteurType === 'expert' ? experts.find((e) => e.id === auteurId)?.nom : comptes.find((c) => c.id === auteurId)?.name

  const avis: Contenu<AvisAModerer>[] = [
    ...avisEtab.map((a) => ({ cible: { table: 'avisEtablissements' as const, id: a.id }, a, ecole: a.etablissementId })),
    ...avisAuto.map((a) => ({ cible: { table: 'avisAutoEcoles' as const, id: a.id }, a, ecole: a.autoEcoleId })),
  ].map(({ cible, a, ecole }) => ({
    cible,
    auteurId: a.compteId,
    etablissementId: ecole,
    vue: { id: cleCible(cible), auteur: a.nom, cible: nomEtab(ecole), note: a.note, texte: a.texte, quand: ilYA(a.le), statut: statut(cible) },
  }))

  const lignesCommentaires: Contenu<CommentaireAModerer>[] = commentaires
    .filter((c) => !c.supprime)
    .map((c) => {
      const cible: Cible = { table: 'commentaires', id: c.id }
      const p = publications.find((x) => x.id === c.publicationId)
      return { cible, auteurId: c.compteId, vue: { id: cleCible(cible), auteur: c.auteur, publication: p ? couper(titrePublication(p), 60) : '—', texte: c.texte, quand: ilYA(c.le), statut: statut(cible) } }
    })

  const contenus: Contenu<ContenuEcole>[] = [
    ...actualites.map((a) => ({ cible: { table: 'actualites' as const, id: a.id }, e: a.etablissementId, type: 'Actualité', titre: a.titre, quand: a.date })),
    ...documents.map((d) => ({ cible: { table: 'documents' as const, id: d.id }, e: d.etablissementId, type: 'Document', titre: d.nom, quand: d.date })),
    ...medias.map((m) => ({ cible: { table: 'medias' as const, id: m.id }, e: m.etablissementId, type: m.video ? 'Vidéo' : 'Photo', titre: rubriques.find((r) => r.id === m.rubrique)?.nom ?? '—', quand: '—' })),
  ].map(({ cible, e, type, titre, quand }) => ({ cible, etablissementId: e, auteurId: e, vue: { id: cleCible(cible), type, titre, etablissement: nomEtab(e), quand, statut: statut(cible) } }))

  // Les signalements reçus, regroupés par contenu visé.
  type Groupe = { cible: Cible; sources: (SourceSignalement & { motif: string; le: string; traitement?: { statut: string; par: string; le: string } })[] }
  const groupes = new Map<string, Groupe>()
  const ajouter = (cible: Cible, source: Groupe['sources'][number]) => {
    const k = cleCible(cible)
    const g = groupes.get(k) ?? { cible, sources: [] }
    g.sources.push(source)
    groupes.set(k, g)
  }
  for (const s of signalements) {
    ajouter(s.commentaireId ? { table: 'commentaires', id: s.commentaireId } : { table: 'publications', id: s.publicationId }, { table: 'signalements', id: s.id, motif: s.motif, le: s.le, traitement: s.traitement })
  }
  for (const s of signalementsAvis) {
    ajouter({ table: s.cible === 'etablissement' ? 'avisEtablissements' : 'avisAutoEcoles', id: s.avisId }, { table: 'signalementsAvis', id: s.id, motif: s.motif, le: s.le, traitement: s.traitement })
  }

  /** Le contenu visé tel que le signalement le cite, son auteur et le type de contenu. */
  const decrire = (c: Cible): { type: string; contenu: string; auteur: string; auteurId?: string } => {
    if (c.table === 'publications') {
      const p = publications.find((x) => x.id === c.id)
      return { type: 'Publication', contenu: p ? `« ${couper(titrePublication(p), 60)} »` : '—', auteur: (p && auteurPublication(p.auteurType, p.auteurId)) ?? '—', auteurId: p?.auteurId }
    }
    if (c.table === 'commentaires') {
      const x = commentaires.find((y) => y.id === c.id)
      return { type: 'Commentaire', contenu: x ? `« ${couper(x.texte, 60)} »` : '—', auteur: x?.auteur ?? '—', auteurId: x?.compteId }
    }
    const a = avis.find((y) => y.cible.table === c.table && y.cible.id === c.id)
    return { type: 'Avis', contenu: a ? `« ${couper(a.vue.texte, 50)} » (${a.vue.note}★) sur ${a.vue.cible}` : '—', auteur: a?.vue.auteur ?? '—', auteurId: a?.auteurId }
  }

  const lignesSignalements: SignalementTraite[] = [...groupes.values()].map((g) => {
    const recents = [...g.sources].sort((x, y) => y.le.localeCompare(x.le))
    // Traité seulement si chaque signalement reçu l'est (un nouveau signalement le remet « À traiter »).
    const traitement = g.sources.every((s) => s.traitement) ? recents[0]?.traitement : undefined
    const d = decrire(g.cible)
    return {
      id: g.sources[0]!.id,
      type: d.type,
      contenu: d.contenu,
      auteur: d.auteur,
      auteurId: d.auteurId,
      motif: libelleMotif(recents[0]?.motif ?? ''),
      nombre: g.sources.length,
      quand: ilYA(recents[0]!.le),
      statut: traitement?.statut ?? 'a-traiter',
      traitePar: traitement?.par,
      traiteLe: traitement?.le,
      cible: g.cible,
      sources: g.sources.map(({ table, id }) => ({ table, id })),
    }
  })

  return { avis, commentaires: lignesCommentaires, contenus, signalements: lignesSignalements, statut }
}
