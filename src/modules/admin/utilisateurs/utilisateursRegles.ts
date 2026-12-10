import type { StatutCompte, StatutDeCompte, TypeEcole } from '@/shared/types'
import { AUJOURDHUI } from '@/shared/utils/periodes'
import { addDays, parseISO } from 'date-fns'
import { jourISO } from '@/shared/utils/dates'

/* --- Onglets (segments d'adresse, jamais traduits) ------------------------- */

/** Les onglets de la liste des utilisateurs ; le premier (personnes physiques) n'a pas de segment. */
export const ONGLETS_LISTE = ['ecoles', 'auto-ecoles', 'consultants', 'entreprises'] as const
export type OngletListe = 'personnes' | (typeof ONGLETS_LISTE)[number]

export const ONGLETS_PERSONNE = ['activite', 'profil-pro', 'candidatures', 'historique'] as const
export const ONGLETS_ETABLISSEMENT = ['documents', 'formations', 'permis', 'planning', 'contenus', 'avis', 'equipe', 'statistiques', 'signalements', 'historique'] as const
export const ONGLETS_CONSULTANT = ['documents', 'expertises', 'services', 'publications', 'candidatures', 'historique'] as const
export const ONGLETS_ENTREPRISE = ['documents', 'offres', 'candidatures', 'historique'] as const

/** Vrai si `valeur` (segment d'adresse) est absent ou fait partie des onglets donnés. */
export function ongletValide(valeur: string | undefined, onglets: readonly string[]) {
  return valeur === undefined || onglets.includes(valeur)
}

/* --- Statut des comptes ---------------------------------------------------- */

/** Les types de comptes : la table où ils vivent et la fiche qui les montre. */
export type TypeCompte = 'personne' | 'ecole' | 'auto-ecole' | 'consultant' | 'entreprise'

export const DUREES = ['7', '30', 'def'] as const
export type Duree = (typeof DUREES)[number]

/** Les motifs proposés par la fenêtre « Suspendre le compte » (le motif est gardé par sa clé). */
export const MOTIFS = ['trompeuses', 'repetes', 'usurpation', 'autre'] as const
export type Motif = (typeof MOTIFS)[number]

export const estDuree = (x: string | undefined): x is Duree => DUREES.some((d) => d === x)
export const estMotif = (x: string | undefined): x is Motif => MOTIFS.some((m) => m === x)

/** Le statut d'un compte école, auto-école ou consultant : sa ligne de `statutsComptes`, sinon Actif. */
export function statutDe(statuts: StatutDeCompte[], id: string): StatutCompte {
  return statuts.find((s) => s.id === id)?.statut ?? 'Actif'
}

/* --- Dates ----------------------------------------------------------------- */

const decaler = (jour: string, n: number) => jourISO(addDays(parseISO(jour), n))

/** Le jour (AAAA-MM-JJ) d'avant `AUJOURDHUI`. */
export const HIER = decaler(AUJOURDHUI, -1)

/** Vrai si le jour (AAAA-MM-JJ…) tombe dans les `n` derniers jours (aujourd'hui compris). */
export function dansLesDerniersJours(date: string, n: number) {
  const jour = date.slice(0, 10)
  return jour > decaler(AUJOURDHUI, -n) && jour <= AUJOURDHUI
}

/** Le moment d'une activité : « aujourdhui » / « hier » (avec l'heure s'il y en a une) ou une date. */
export function moment(date: string): { jour: 'aujourdhui' | 'hier' | 'date'; heure?: string } {
  const jour = date.slice(0, 10)
  const heure = date.length > 10 ? date.slice(11, 16) : undefined
  if (jour === AUJOURDHUI) return { jour: 'aujourdhui', heure }
  if (jour === HIER) return { jour: 'hier', heure }
  return { jour: 'date' }
}


/* --- Établissements -------------------------------------------------------- */

/** La clé de traduction d'un type d'école (badge court, libellé long, puce). */
export const CLE_TYPE: Record<TypeEcole, 'ipes' | 'cfp' | 'linguistique' | 'autre' | 'autoEcole'> = { IPES: 'ipes', CFP: 'cfp', 'Centre linguistique': 'linguistique', Autre: 'autre', 'Auto-école': 'autoEcole' }

/** Le segment du type dans les adresses du site public (`/ecoles/ipes|cfp|autres`). */
const SEGMENT_TYPE: Record<TypeEcole, string> = { IPES: 'ipes', CFP: 'cfp', 'Centre linguistique': 'centres-linguistiques', Autre: 'autres', 'Auto-école': 'auto-ecoles' }

/** L'adresse de la fiche publique d'un établissement ou d'une auto-école sur le site YIBOLO. */
export function lienPublic(site: string, cible: { type: TypeEcole; id: string }) {
  return cible.type === 'Auto-école' ? `${site}/ecoles/auto-ecoles/${cible.id}` : `${site}/ecoles/${SEGMENT_TYPE[cible.type]}/etablissement/${cible.id}`
}

/** « Auto-École Conduite Plus » → « Conduite Plus » (titres, fil d'Ariane, signalements qui la citent ainsi). */
export const nomCourtAutoEcole = (nom: string) => nom.replace(/^Auto-[ÉE]cole\s+/i, '')

/** Moyenne de notes, arrondie à une décimale (undefined sans note). */
export function moyenne(notes: number[]) {
  return notes.length ? Math.round((notes.reduce((s, n) => s + n, 0) / notes.length) * 10) / 10 : undefined
}

/** Vrai si un nom d'auteur (« Vanessa T. », « Jean Dupont ») désigne la personne `nom`. */
export function memeAuteur(nom: string, auteur: string) {
  const a = auteur.trim().toLowerCase()
  const mots = nom.trim().toLowerCase().split(/\s+/)
  if (a === mots.join(' ')) return true
  const [prenom, ...reste] = mots
  const initiale = reste.at(-1)?.[0]
  return !!prenom && !!initiale && a === `${prenom} ${initiale}.`
}

/** Le texte d'un signalement concerne-t-il cet établissement (auteur, nom ou sigle cité) ? */
export function concerne(signalement: { auteur: string; contenu: string }, nom: string, sigle?: string) {
  if (signalement.auteur === nom || signalement.contenu.includes(nom)) return true
  if (!sigle) return false
  return new RegExp(`(^|[^\\p{L}])${sigle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'u').test(signalement.contenu)
}

/* --- Export ---------------------------------------------------------------- */

/** Télécharge un tableau en CSV (séparateur « ; », lisible par Excel en français). */
export function telechargerCsv(nomFichier: string, lignes: string[][]) {
  const cellule = (x: string) => (/[";\n]/.test(x) ? `"${x.replaceAll('"', '""')}"` : x)
  const texte = `﻿${lignes.map((l) => l.map(cellule).join(';')).join('\r\n')}`
  const url = URL.createObjectURL(new Blob([texte], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nomFichier
  a.click()
  URL.revokeObjectURL(url)
}

/* --- Types de contenus (valeurs des données, traduites à l'affichage) ------ */

const TYPES_CONTENU = {
  Actualité: 'actualite',
  Photo: 'photo',
  Document: 'document',
  Vidéo: 'video',
  Formation: 'formation',
  Avis: 'avis',
  Commentaire: 'commentaire',
  Publication: 'publication',
  Compte: 'compte',
} as const
export type CleTypeContenu = (typeof TYPES_CONTENU)[keyof typeof TYPES_CONTENU]

/** La clé de traduction d'un type de contenu des données (« Actualité » → « actualite »), ou undefined s'il est inconnu. */
export function cleTypeContenu(type: string): CleTypeContenu | undefined {
  return Object.entries(TYPES_CONTENU).find(([k]) => k === type)?.[1]
}
