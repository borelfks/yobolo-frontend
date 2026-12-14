import { z } from 'zod'
import { CIVILITES } from '@/shared/utils/personne'

/*
 * La civilité est obligatoire (décision du 2026-12-14) : rien n'est coché
 * d'avance, le formulaire demande de choisir. Elle donne aussi la silhouette
 * de la personne quand elle n'a pas de photo (`photoDePersonne`).
 * Réservé aux formulaires (zod n'entre pas dans les routes ni les cadres).
 */

/** Une civilité, ou rien tant que la personne n'a pas choisi. */
export type CiviliteSaisie = (typeof CIVILITES)[number] | ''

/** Le champ « Civilité » d'un formulaire : vide refusé, avec ce message. */
export const champCivilite = (message: string) => z.enum(['', ...CIVILITES]).refine((v) => v !== '', message)
