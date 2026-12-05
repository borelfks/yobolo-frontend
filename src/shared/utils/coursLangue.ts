import type { Formation, FormuleCours, ModaliteCours, NiveauCecrl, PublicCours } from '@/shared/types'

/*
 * Les cours de langue d'un centre linguistique (demande du 2026-12-05) : les
 * listes de choix (libellés : common, coursLangue.<liste>.<clé>) et ce qui se
 * calcule à partir d'un cours. Servent à « Créer un cours » (espace pro) et à
 * la page publique d'un cours.
 */

/** Les niveaux du Cadre européen commun de référence pour les langues (CECRL), du débutant à la maîtrise. */
export const NIVEAUX_CECRL: readonly NiveauCecrl[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
export const FORMULES_COURS: readonly FormuleCours[] = ['intensif', 'extensif', 'weekend', 'particulier', 'entreprise']
export const MODALITES_COURS: readonly ModaliteCours[] = ['presentiel', 'enLigne', 'hybride']
export const PUBLICS_COURS: readonly PublicCours[] = ['enfants', 'adolescents', 'etudiants', 'adultes', 'professionnels']

/** Les examens et certifications de langue préparés le plus souvent au Cameroun (noms propres, non traduits). */
export const EXAMENS_LANGUE = ['TOEIC', 'TOEFL', 'IELTS', 'Cambridge English', 'DELF', 'DALF', 'TCF', 'TCF Canada', 'TCF Québec', 'TEF Canada', 'Goethe-Zertifikat', 'DELE', 'HSK'] as const

/** Une formation est un cours de langue quand elle a ses niveaux CECRL (centre linguistique). */
export const estCoursDeLangue = (f: Pick<Formation, 'niveauDepart'>) => !!f.niveauDepart

/** Les niveaux d'un cours : « A1 → B2 », ou un seul niveau (« B1 »). */
export const niveauxDuCours = (f: Pick<Formation, 'niveauDepart' | 'niveauVise'>) => (!f.niveauDepart ? '' : !f.niveauVise || f.niveauVise === f.niveauDepart ? f.niveauDepart : `${f.niveauDepart} → ${f.niveauVise}`)
