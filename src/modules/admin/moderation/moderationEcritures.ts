import { data } from '@/data'
import type { EntreeJournal } from '@/shared/types'
import { cleCible, quandJournal, type Cible, type SignalementTraite } from './moderationRegles'

/**
 * Les écritures de la modération, partagées avec les signalements : masquer
 * ou rétablir un contenu du site (table `moderations`), décision sur un
 * signalement (sur les signalements du site eux-mêmes), journal d'activité.
 */

/** Masque (ou rétablit) un contenu du site : une ligne de `moderations`, que le site lit pour ne plus l'afficher. */
export async function ecrireStatut(cible: Cible, masquer: boolean, motif = '', par = '') {
  const id = cleCible(cible)
  if (masquer) await data.put('moderations', { id, statut: 'Masqué', motif, le: new Date().toISOString(), par })
  else await data.remove('moderations', id)
}

/** Supprime un contenu du site. */
export async function supprimerContenu(cible: Cible) {
  await data.remove(cible.table, cible.id)
  await data.remove('moderations', cleCible(cible))
}

/**
 * Décision sur un signalement : il passe dans « Traités » avec la décision
 * (« Masqué », « Ignoré », « Auteur suspendu », « Supprimé »), l'administrateur
 * qui l'a prise et l'heure. Elle est notée sur chaque signalement reçu pour ce contenu.
 */
export async function deciderSignalement(s: SignalementTraite, decision: string, par: string) {
  const traitement = { statut: decision, par, le: new Date().toISOString() }
  for (const source of s.sources) await data.update(source.table, source.id, { traitement })
}

/** Remet un signalement « À traiter ». */
export async function rouvrirSignalement(s: SignalementTraite) {
  for (const source of s.sources) await data.update(source.table, source.id, { traitement: undefined })
}

/** Ajoute une ligne en tête du journal d'activité de l'équipe. */
export async function journaliser(qui: string, action: string, objet: string, ton: EntreeJournal['ton']) {
  await data.create('journal', { quand: quandJournal(), qui, action, objet, ton }, 'j')
}
