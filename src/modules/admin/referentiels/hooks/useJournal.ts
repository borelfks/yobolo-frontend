import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import type { EntreeJournal } from '@/shared/types'
import { journalFr } from '@/modules/admin/referentiels/referentiels'
import { ajouterAuJournal } from '@/modules/admin/journal'

export type ActionJournal =
  | 'elementAjoute'
  | 'elementRenomme'
  | 'elementDesactive'
  | 'elementActive'
  | 'elementSupprime'
  | 'elementDeplace'
  | 'iconeChangee'
  | 'motsClesChanges'
  | 'lieuAjoute'
  | 'lieuRenomme'
  | 'lieuDesactive'
  | 'lieuReactive'

/** Ajoute une ligne au journal d'activité de l'équipe (qui, quand, quoi), en français comme les données. */
export function useJournal() {
  const moi = useAdministrateur()
  return (action: ActionJournal, objet: string, ton: EntreeJournal['ton']) =>
    ajouterAuJournal({ qui: moi?.nom ?? '', action: journalFr()(`journal.actions.${action}`), objet, ton })
}
