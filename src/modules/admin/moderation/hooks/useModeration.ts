import { useCollection } from '@/modules/admin/donnees'
import type { AvisAModerer, CommentaireAModerer, ContenuEcole, SignalementAdmin, StatutModeration } from '@/modules/admin/types'
import {
  cleCible,
  couper,
  ilYA,
  journalFr,
  signalementsParCible,
  statutPublication,
  titrePublication,
  type Cible,
  type PublicationModeree,
} from '../moderationRegles'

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
  aTraiter: SignalementAdmin[]
}

export type LignePublication = LigneModeration & {
  extrait: string
  auteur: string
  photo?: string
  domaineId?: string
  domaine: string
  lectures: number
  signalements: number
}
export type LigneAvis = LigneModeration & { avis: AvisAModerer }
export type LigneCommentaire = LigneModeration & { commentaire: CommentaireAModerer }
export type LigneContenu = LigneModeration & { contenu: ContenuEcole }

/**
 * Tout ce que la modération affiche, calculé à partir des données : les
 * contenus de chaque onglet, leur statut et les signalements qui les visent.
 */
export function useModeration() {
  const publications = useCollection('publications') as PublicationModeree[]
  const experts = useCollection('experts')
  const domaines = useCollection('domainesExpertise')
  const avis = useCollection('moderationAvis')
  const commentaires = useCollection('moderationCommentaires')
  const contenus = useCollection('contenusEcoles')
  const signalements = useCollection('signalements')

  const fr = journalFr()
  const parCible = signalementsParCible(signalements, { publications, avis, commentaires, contenus })
  const de = (cible: Cible) => parCible.get(cleCible(cible)) ?? []
  const aTraiter = (cible: Cible) => de(cible).filter((s) => s.statut === 'a-traiter')

  const lignesPublications: LignePublication[] = publications.map((p) => {
    const cible: Cible = { table: 'publications', id: p.id }
    const expert = experts.find((e) => e.id === p.auteurId)
    const domaine = domaines.find((d) => d.id === expert?.domaineId)
    const auteur = expert?.nom ?? '—'
    const titre = titrePublication(p)
    const ouverts = aTraiter(cible)
    return {
      id: p.id,
      cible,
      statut: statutPublication(p, de(cible)),
      qui: `${auteur} · ${ilYA(p.publieeLe)}`,
      texte: p.texte,
      objet: fr('journal.objet.publication', { titre: couper(titre, 40) }),
      aTraiter: ouverts,
      extrait: couper(titre, 80),
      auteur,
      photo: expert?.photo,
      domaineId: domaine?.id,
      domaine: domaine?.nom ?? '—',
      lectures: p.lectures,
      signalements: ouverts.reduce((n, s) => n + s.nombre, 0),
    }
  })

  const lignesAvis: LigneAvis[] = avis.map((a) => {
    const cible: Cible = { table: 'moderationAvis', id: a.id }
    return { id: a.id, cible, statut: a.statut, qui: `${a.auteur} · ${a.quand}`, texte: a.texte, objet: fr('journal.objet.avis', { cible: a.cible }), aTraiter: aTraiter(cible), avis: a }
  })

  const lignesCommentaires: LigneCommentaire[] = commentaires.map((c) => {
    const cible: Cible = { table: 'moderationCommentaires', id: c.id }
    return { id: c.id, cible, statut: c.statut, qui: `${c.auteur} · ${c.quand}`, texte: c.texte, objet: fr('journal.objet.commentaire', { publication: c.publication }), aTraiter: aTraiter(cible), commentaire: c }
  })

  const lignesContenus: LigneContenu[] = contenus.map((k) => {
    const cible: Cible = { table: 'contenusEcoles', id: k.id }
    return { id: k.id, cible, statut: k.statut, qui: `${k.etablissement} · ${k.quand}`, texte: `${k.type} : ${k.titre}`, objet: fr('journal.objet.contenu', { type: k.type, titre: k.titre }), aTraiter: aTraiter(cible), contenu: k }
  })

  return { publications: lignesPublications, avis: lignesAvis, commentaires: lignesCommentaires, contenus: lignesContenus }
}
