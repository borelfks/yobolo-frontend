/*
 * Le devis comparatif (canevas, page 4) : la même demande à 3 consultants au
 * plus ; chacun répond par un devis ; le client en choisit un.
 */

/** Les 4 étapes : la demande, les consultants, l'envoi, la comparaison des devis. */
export const ETAPES_DEVIS = ['demande', 'consultants', 'envoi', 'comparer'] as const
/** Trois consultants au plus. */
export const MAX_DEVIS = 3
