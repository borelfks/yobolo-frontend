import { data } from '@/modules/admin/donnees'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import type { EntreeJournal } from '@/modules/admin/types'
import { journalFr, maintenantJournal } from '../referentiels'

export type ActionJournal =
  | 'elementAjoute'
  | 'elementRenomme'
  | 'elementDesactive'
  | 'elementActive'
  | 'elementSupprime'
  | 'elementDeplace'
  | 'lieuAjoute'
  | 'lieuRenomme'
  | 'lieuDesactive'
  | 'lieuReactive'

/** Ajoute une ligne au journal d'activité de l'équipe (qui, quand, quoi), en français comme les données. */
export function useJournal() {
  const moi = useAdministrateur()
  return (action: ActionJournal, objet: string, ton: EntreeJournal['ton']) =>
    data.create('journal', { quand: maintenantJournal(), qui: moi?.nom ?? '', action: journalFr()(`journal.actions.${action}`), objet, ton }, 'j')
}
