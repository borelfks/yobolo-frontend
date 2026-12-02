import type { AutoEcole, Etablissement, Expert, Personne } from '@/modules/admin/types'

/** Les onglets des signalements : « À traiter » (sans segment dans l'adresse) et « traites ». */
export type OngletSignalements = 'a-traiter' | 'traites'

/** Les décisions possibles sur un signalement (valeurs enregistrées, en français) et leur clé de traduction. */
export const DECISIONS = { Masqué: 'masque', Ignoré: 'ignore', 'Auteur suspendu': 'suspendu', Supprimé: 'supprime' } as const
export type Decision = keyof typeof DECISIONS
export const cleDecision = (statut: string) => DECISIONS[statut as Decision] ?? null

/** Le compte de l'auteur d'un contenu signalé : une personne (table `personnes`) ou un établissement, une auto-école, un consultant (statut dans `statutsComptes`). */
export type CompteAuteur = { table: 'personnes' | 'statutsComptes'; id: string }

/**
 * Retrouve le compte de l'auteur d'un signalement par son nom : nom exact
 * (consultant, établissement, auto-école, personne) ou « Prénom N. » pour une
 * personne (« Brice T. » → Brice Tamo). `null` : auteur inconnu ou supprimé.
 */
export function compteDeLAuteur(auteur: string, t: { personnes: Personne[]; experts: Expert[]; etablissements: Etablissement[]; autoEcoles: AutoEcole[] }): CompteAuteur | null {
  const pro = [...t.experts, ...t.etablissements, ...t.autoEcoles].find((x) => x.nom === auteur)
  if (pro) return { table: 'statutsComptes', id: pro.id }
  const exacte = t.personnes.find((p) => p.nom === auteur)
  if (exacte) return { table: 'personnes', id: exacte.id }
  const m = /^(\S+) (\p{Lu})\.$/u.exec(auteur)
  if (m) {
    const [, prenom, initiale] = m
    const p = t.personnes.find((x) => {
      const [premier, second] = x.nom.split(' ')
      return premier === prenom && second?.startsWith(initiale ?? '')
    })
    if (p) return { table: 'personnes', id: p.id }
  }
  return null
}
