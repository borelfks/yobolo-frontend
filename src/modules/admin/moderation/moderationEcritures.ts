import { data } from '@/modules/admin/donnees'
import type { AvisAModerer, CommentaireAModerer, ContenuEcole, EntreeJournal, SignalementAdmin, StatutModeration } from '@/modules/admin/types'
import { quandJournal, type Cible, type PublicationModeree, type SignalementTraite } from './moderationRegles'

/**
 * Les écritures de la modération, partagées avec les signalements : statut
 * d'un contenu, décision sur un signalement, ligne du journal d'activité.
 */

/** Masque (ou rétablit) un contenu dans sa table. Une publication est « Masquée », les autres contenus « Masqué ». */
export async function ecrireStatut(cible: Cible, masquer: boolean) {
  const statut: StatutModeration = masquer ? 'Masqué' : 'Visible'
  switch (cible.table) {
    case 'publications': {
      const patch: Partial<PublicationModeree> = { statutModeration: masquer ? 'Masquée' : 'Visible' }
      await data.update('publications', cible.id, patch)
      return
    }
    case 'moderationAvis': {
      const patch: Partial<AvisAModerer> = { statut }
      await data.update('moderationAvis', cible.id, patch)
      return
    }
    case 'moderationCommentaires': {
      const patch: Partial<CommentaireAModerer> = { statut }
      await data.update('moderationCommentaires', cible.id, patch)
      return
    }
    case 'contenusEcoles': {
      const patch: Partial<ContenuEcole> = { statut }
      await data.update('contenusEcoles', cible.id, patch)
    }
  }
}

/** Supprime un contenu de sa table. */
export async function supprimerContenu(cible: Cible) {
  await data.remove(cible.table, cible.id)
}

/**
 * Décision sur un signalement : il passe dans « Traités » avec la décision
 * (« Masqué », « Ignoré », « Auteur suspendu », « Supprimé »), l'administrateur
 * qui l'a prise et l'heure.
 */
export async function deciderSignalement(s: SignalementAdmin, decision: string, par: string) {
  const patch: Partial<SignalementTraite> = { statut: decision, traitePar: par, traiteLe: new Date().toISOString() }
  await data.update('signalements', s.id, patch)
}

/** Remet un signalement « À traiter ». */
export async function rouvrirSignalement(s: SignalementAdmin) {
  const patch: Partial<SignalementTraite> = { statut: 'a-traiter', traitePar: undefined, traiteLe: undefined }
  await data.update('signalements', s.id, patch)
}

/** Ajoute une ligne en tête du journal d'activité de l'équipe. */
export async function journaliser(qui: string, action: string, objet: string, ton: EntreeJournal['ton']) {
  await data.create('journal', { quand: quandJournal(), qui, action, objet, ton }, 'j')
}
