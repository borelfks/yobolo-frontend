import i18next from 'i18next'
import type { AvisAModerer, CommentaireAModerer, ContenuEcole, Publication, SignalementAdmin, StatutModeration } from '@/modules/admin/types'
import { format } from 'date-fns'
import { dateRelative } from '@/shared/utils/dates'

/** Les onglets de la modération (segment de l'adresse ; le premier n'en a pas). */
export const ONGLETS_MODERATION = ['publications', 'avis', 'commentaires', 'contenus-ecoles'] as const
export type OngletModeration = (typeof ONGLETS_MODERATION)[number]

/**
 * Une publication vue par la modération : le statut posé par l'administration
 * est gardé sur l'élément de `publications` (champ facultatif, sans toucher au
 * type partagé avec le front).
 */
export type PublicationModeree = Publication & { statutModeration?: StatutModeration }

/** Un signalement avec la date à laquelle il a été traité (pour ranger « Traités » du plus récent au plus ancien). */
export type SignalementTraite = SignalementAdmin & { traiteLe?: string }

/** Le contenu visé par une action de modération : sa table et son identifiant. */
export type Cible = { table: 'publications' | 'moderationAvis' | 'moderationCommentaires' | 'contenusEcoles'; id: string }

export const cleCible = (c: Cible) => `${c.table}:${c.id}`

/** Texte comparable : apostrophes droites, sans « … », espaces simples, minuscules. */
const normaliser = (s: string) =>
  s
    .replace(/[’‘]/g, "'")
    .replace(/…/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

/** Le texte cité entre « » dans un signalement (« Créer sa SARL au Cameroun en 2026… » → « créer sa sarl au cameroun en 2026 »). */
function citation(contenu: string) {
  const m = /«\s*([^»]+?)\s*»/.exec(contenu)
  return m?.[1] ? normaliser(m[1]).replace(/[\s,]+$/, '') : null
}

type Tables = { publications: Publication[]; avis: AvisAModerer[]; commentaires: CommentaireAModerer[]; contenus: ContenuEcole[] }

const TYPES_CONTENU_ECOLE = ['Actualité', 'Photo', 'Document', 'Vidéo']

/**
 * Le contenu qu'un signalement vise, retrouvé dans les tables de la modération
 * (texte cité ou auteur de l'avis). `null` pour un compte, ou un contenu qui
 * n'existe plus.
 */
export function cibleDuSignalement(s: SignalementAdmin, t: Tables): Cible | null {
  const cite = citation(s.contenu)
  if (s.type === 'Publication' && cite) {
    const p = t.publications.find((x) => normaliser(x.titre ?? x.texte).startsWith(cite) || normaliser(x.texte).startsWith(cite))
    return p ? { table: 'publications', id: p.id } : null
  }
  if (s.type === 'Avis') {
    const a = t.avis.find((x) => x.auteur === s.auteur)
    return a ? { table: 'moderationAvis', id: a.id } : null
  }
  if (s.type === 'Commentaire' && cite) {
    const c = t.commentaires.find((x) => normaliser(x.texte).startsWith(cite))
    return c ? { table: 'moderationCommentaires', id: c.id } : null
  }
  if (TYPES_CONTENU_ECOLE.includes(s.type) && cite) {
    const k = t.contenus.find((x) => normaliser(x.titre).startsWith(cite))
    return k ? { table: 'contenusEcoles', id: k.id } : null
  }
  return null
}

/** Les signalements rangés par contenu visé (clé `table:id`). */
export function signalementsParCible(signalements: SignalementAdmin[], t: Tables) {
  const parCible = new Map<string, SignalementAdmin[]>()
  for (const s of signalements) {
    const c = cibleDuSignalement(s, t)
    if (!c) continue
    const k = cleCible(c)
    parCible.set(k, [...(parCible.get(k) ?? []), s])
  }
  return parCible
}

export const estMasque = (statut: StatutModeration) => statut !== 'Visible'

/**
 * Le statut d'une publication : celui posé par l'administration, sinon
 * « Masquée » si un signalement traité l'a masquée.
 */
export function statutPublication(p: PublicationModeree, signalements: SignalementAdmin[]): StatutModeration {
  if (p.statutModeration) return p.statutModeration
  return signalements.some((s) => s.statut === 'Masqué') ? 'Masquée' : 'Visible'
}

/** Clé de traduction d'un statut de modération (« Visible », « Masqué », « Masquée »). */
export const CLES_STATUT = { Visible: 'visible', Masqué: 'masque', Masquée: 'masquee' } as const satisfies Record<StatutModeration, string>

/** Clés de traduction des types de contenu signalés ou modérés (valeurs des données, en français). */
const CLES_TYPE = {
  Publication: 'publication',
  Avis: 'avis',
  Commentaire: 'commentaire',
  Actualité: 'actualite',
  Photo: 'photo',
  Document: 'document',
  Vidéo: 'video',
  Compte: 'compte',
} as const
export type CleType = (typeof CLES_TYPE)[keyof typeof CLES_TYPE]
export const cleType = (type: string): CleType | null => CLES_TYPE[type as keyof typeof CLES_TYPE] ?? null

/** Clés de traduction des motifs de signalement et de masquage. */
const CLES_MOTIF = {
  'Publicité ou spam': 'spam',
  'Information fausse': 'fausse',
  'Contenu choquant': 'choquant',
  'Propos injurieux': 'injurieux',
  'Faux avis': 'fauxAvis',
  'Contenu trompeur': 'trompeur',
  'Usurpation d’identité': 'usurpation',
} as const
export type CleMotif = (typeof CLES_MOTIF)[keyof typeof CLES_MOTIF]
export const cleMotif = (motif: string): CleMotif | null => CLES_MOTIF[motif as keyof typeof CLES_MOTIF] ?? null

/** Les motifs proposés dans la fenêtre « Masquer le contenu » (valeurs enregistrées, en français). */
export const MOTIFS_MASQUAGE = ['Publicité ou spam', 'Information fausse', 'Contenu choquant', 'Propos injurieux'] as const
export type MotifMasquage = (typeof MOTIFS_MASQUAGE)[number]

/** « il y a 3 jours » / « 3 days ago », selon la langue. */
export function ilYA(iso: string, maintenant: Date | number = Date.now()) {
  return dateRelative(iso, { maintenant, style: 'long', semaine: false })
}

/** Un texte coupé à `n` caractères, avec « … ». */
export const couper = (texte: string, n: number) => (texte.length > n ? `${texte.slice(0, n).trimEnd()}…` : texte)

/** La première ligne d'une publication (son titre quand elle n'en a pas). */
export const titrePublication = (p: Publication) => p.titre ?? p.texte.split('\n')[0] ?? p.texte

/**
 * Les textes du journal d'activité : ce sont des données (comme celles du
 * serveur), écrites en français quelle que soit la langue de l'écran.
 */
export const journalFr = () => i18next.getFixedT('fr', 'admin-moderation')

/** « Aujourd’hui, 10:42 » : l'heure d'une ligne du journal, comme les lignes de départ. */
export function quandJournal(d = new Date()) {
  return journalFr()('journal.quand', { heure: format(d, 'HH:mm') })
}
