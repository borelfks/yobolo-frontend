import { SUJET_SITE_WEB } from '@/shared/hooks/useProposerSiteWeb'

/*
 * L'assistance : les demandes envoyées par le formulaire « Vous ne trouvez pas
 * votre réponse ? » du site (page Aide et contact, ou depuis la bulle d'aide
 * quand l'assistant n'a pas de réponse).
 */

/** Les onglets : à traiter (sans segment d'adresse), traitées, sites web (écoles et entreprises sans site, demandes « Être contacté »). */
export type OngletAssistance = 'a-traiter' | 'traitees' | 'sites-web'

/** Le statut enregistré → la fin de sa clé de traduction et la couleur de son badge. */
/** « Envoyée » s'affiche « Nouvelle » (personne ne l'a ouverte : c'est ce que compte le menu), « En cours » s'affiche « Lue » (en attente de réponse). */
export const CLES_STATUT = { Envoyée: 'nouvelle', 'En cours': 'lue', Traitée: 'traitee' } as const
export const VARIANTES_STATUT = { Envoyée: 'blue', 'En cours': 'amber', Traitée: 'green' } as const

/** Le sujet choisi dans le formulaire (texte français des données) → la fin de sa clé de traduction. */
const CLES_SUJET = {
  'Mon compte': 'compte',
  'Écoles et formations': 'ecoles',
  'Auto-écoles': 'auto',
  Avis: 'avis',
  Favoris: 'favoris',
  'Espace professionnel': 'pro',
  Autre: 'autre',
  [SUJET_SITE_WEB]: 'siteWeb',
} as const

/** La clé de traduction d'un sujet, ou `null` pour un sujet inconnu (affiché tel quel). */
export const cleSujet = (sujet: string) => (sujet in CLES_SUJET ? CLES_SUJET[sujet as keyof typeof CLES_SUJET] : null)
