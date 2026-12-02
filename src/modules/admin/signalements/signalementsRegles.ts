/** Les onglets des signalements : « À traiter » (sans segment dans l'adresse) et « traites ». */
export type OngletSignalements = 'a-traiter' | 'traites'

/** Les décisions possibles sur un signalement (valeurs enregistrées, en français) et leur clé de traduction. */
export const DECISIONS = { Masqué: 'masque', Ignoré: 'ignore', 'Auteur suspendu': 'suspendu', Supprimé: 'supprime' } as const
export type Decision = keyof typeof DECISIONS
export const cleDecision = (statut: string) => DECISIONS[statut as Decision] ?? null

/** Le compte de l'auteur d'un contenu signalé : un compte du site, un établissement ou un consultant (son statut est dans `statutsComptes`). */
export type CompteAuteur = { id: string }
