import { useCollection } from '@/data'
import { useContenusDuSite } from './useContenusDuSite'
import type { AvisAModerer, CommentaireAModerer, ContenuEcole, StatutModeration } from '@/shared/types'
import { nomsDesDomaines, useLectures } from '@/data/hooks'
import { texteBrut } from '@/shared/utils/texteEnrichi'
import { nombreDeVues } from '@/shared/utils/publications'
import {
  cleCible,
  couper,
  ilYA,
  journalFr,
  titrePublication,
  type Cible,
  type SignalementTraite,
} from '@/modules/admin/moderation/moderationRegles'

/** Ce que toutes les lignes de la modération ont en commun (actions, fenêtres, journal). */
export type LigneModeration = {
  id: string
  cible: Cible
  statut: StatutModeration
  /** Fenêtres « Masquer » et « Voir » : qui et quand, puis le texte. */
  qui: string
  texte: string
  /** Objet de la ligne du journal (en français, comme les données). */
  objet: string
  /** Les signalements encore à traiter sur ce contenu. */
  aTraiter: SignalementTraite[]
}

export type LignePublication = LigneModeration & {
  extrait: string
  auteur: string
  photo?: string
  domainesIds: string[]
  domaine: string
  lectures: number
  signalements: number
}
export type LigneAvis = LigneModeration & { avis: AvisAModerer }
export type LigneCommentaire = LigneModeration & { commentaire: CommentaireAModerer }
export type LigneContenu = LigneModeration & { contenu: ContenuEcole }
/** Une offre d'emploi à modérer : son titre, son entreprise, sa date et le nombre de candidatures. */
export type LigneOffre = LigneModeration & { titre: string; domaine: string; entreprise: string; publiee: string; candidatures: number }

/**
 * Tout ce que la modération affiche, calculé à partir des données : les
 * contenus de chaque onglet, leur statut et les signalements qui les visent.
 */
export function useModeration() {
  const site = useContenusDuSite()
  const publications = useCollection('publications')
  const lectures = useLectures()
  const experts = useCollection('experts')
  const domaines = useCollection('domainesExpertise')
  const offres = useCollection('offres')
  const domainesExpertise = useCollection('domainesExpertise')
  const entreprises = useCollection('entreprises')
  const candidatures = useCollection('candidatures')

  const fr = journalFr()
  const parCible = new Map<string, SignalementTraite[]>()
  for (const s of site.signalements) if (s.cible) parCible.set(cleCible(s.cible), [...(parCible.get(cleCible(s.cible)) ?? []), s])
  const aTraiter = (cible: Cible) => (parCible.get(cleCible(cible)) ?? []).filter((s) => s.statut === 'a-traiter')

  // Un brouillon n'est pas sur le site : il n'est pas à modérer.
  const lignesPublications: LignePublication[] = publications.filter((p) => p.statut !== 'brouillon').map((p) => {
    const cible: Cible = { table: 'publications', id: p.id }
    const expert = experts.find((e) => e.id === p.auteurId)
    const auteur = expert?.nom ?? '—'
    const titre = titrePublication(p)
    const ouverts = aTraiter(cible)
    return {
      id: p.id,
      cible,
      statut: site.statut(cible, true),
      qui: `${auteur} · ${ilYA(p.publieeLe)}`,
      texte: [p.titre?.trim(), texteBrut(p.texte).trim()].filter(Boolean).join('\n\n'),
      objet: fr('journal.objet.publication', { titre: couper(titre, 40) }),
      aTraiter: ouverts,
      extrait: couper(titre, 80),
      auteur,
      photo: expert?.photo,
      domainesIds: expert?.domaines ?? [],
      domaine: nomsDesDomaines(domaines, expert?.domaines).join(', ') || '—',
      lectures: nombreDeVues(p, lectures),
      signalements: ouverts.reduce((n, s) => n + s.nombre, 0),
    }
  })

  const lignesAvis: LigneAvis[] = site.avis.map(({ cible, vue: a }) => ({ id: a.id, cible, statut: a.statut, qui: `${a.auteur} · ${a.quand}`, texte: a.texte, objet: fr('journal.objet.avis', { cible: a.cible }), aTraiter: aTraiter(cible), avis: a }))

  const lignesCommentaires: LigneCommentaire[] = site.commentaires.map(({ cible, vue: c }) => ({ id: c.id, cible, statut: c.statut, qui: `${c.auteur} · ${c.quand}`, texte: c.texte, objet: fr('journal.objet.commentaire', { publication: c.publication }), aTraiter: aTraiter(cible), commentaire: c }))

  const lignesContenus: LigneContenu[] = site.contenus.map(({ cible, vue: k }) => ({ id: k.id, cible, statut: k.statut, qui: [k.etablissement, k.quand].filter((x) => x && x !== '—').join(' · '), texte: `${k.type} : ${k.titre}`, objet: fr('journal.objet.contenu', { type: k.type, titre: k.titre }), aTraiter: aTraiter(cible), contenu: k }))

  const lignesOffres: LigneOffre[] = [...offres]
    .sort((a, b) => b.le.localeCompare(a.le))
    .map((o) => {
      const cible: Cible = { table: 'offres', id: o.id }
      const entreprise = entreprises.find((e) => e.id === o.entrepriseId)?.nom ?? '—'
      return { id: o.id, cible, statut: site.statut(cible, true), qui: `${entreprise} · ${ilYA(o.le)}`, texte: `${o.titre}\n\n${o.description}`, objet: fr('journal.objet.offre', { titre: o.titre }), aTraiter: [], titre: o.titre, domaine: nomsDesDomaines(domainesExpertise, o.domaines).join(', '), entreprise, publiee: ilYA(o.le), candidatures: candidatures.filter((c) => c.offreId === o.id).length }
    })

  return { publications: lignesPublications, avis: lignesAvis, commentaires: lignesCommentaires, contenus: lignesContenus, offres: lignesOffres }
}
