import i18next from 'i18next'
import type { Publication, SignalementAdmin, StatutModeration } from '@/shared/types'
import { format } from 'date-fns'
import { dateRelative } from '@/shared/utils/dates'

/** Les onglets de la modération (segment de l'adresse ; le premier n'en a pas). */
export const ONGLETS_MODERATION = ['publications', 'avis', 'commentaires', 'contenus-ecoles'] as const
export type OngletModeration = (typeof ONGLETS_MODERATION)[number]

/**
 * Les contenus du site que l'équipe peut masquer : leur table et leur
 * identifiant. Un contenu masqué a sa ligne dans `moderations` (clé
 * « table:id »), et le site ne l'affiche plus.
 */
export type TableModeree = 'publications' | 'commentaires' | 'avisEtablissements' | 'avisAutoEcoles' | 'actualites' | 'documents' | 'medias'
export type Cible = { table: TableModeree; id: string }

export const cleCible = (c: Cible) => `${c.table}:${c.id}`

/** La clé « table:id » d'une ligne de la modération → le contenu visé. */
export const cibleDeCle = (cle: string): Cible => {
  const i = cle.indexOf(':')
  return { table: cle.slice(0, i) as TableModeree, id: cle.slice(i + 1) }
}

/** D'où vient un signalement : un signalement de publication ou de commentaire, ou un signalement d'avis. */
export type SourceSignalement = { table: 'signalements' | 'signalementsAvis'; id: string }

/**
 * Un signalement vu par l'équipe : tous les signalements reçus pour un même
 * contenu, regroupés (`nombre`), avec le contenu visé (`cible`), le compte de
 * son auteur (`auteurId`), la décision prise et sa date.
 */
export type SignalementTraite = SignalementAdmin & { traiteLe?: string; cible: Cible | null; auteurId?: string; sources: SourceSignalement[] }

export const estMasque = (statut: StatutModeration) => statut !== 'Visible'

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

/**
 * Le motif d'un signalement du site, tel que l'équipe le lit (en français,
 * comme les données) : les motifs des publications et commentaires
 * (`MotifDeSignalement`) et ceux des avis (fenêtre « Signaler cet avis »).
 */
const LIBELLES_MOTIF: Record<string, string> = {
  spam: 'Publicité ou spam',
  proposHaineux: 'Propos injurieux',
  contenuTrompeur: 'Contenu trompeur',
  horsSujet: 'Hors sujet',
  inappropriate: 'Contenu choquant',
  false: 'Faux avis',
  other: 'Autre',
}
export const libelleMotif = (motif: string) => LIBELLES_MOTIF[motif] ?? motif
