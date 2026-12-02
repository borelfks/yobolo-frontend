import { data } from '@/modules/admin/donnees'
import type { EntreeJournal } from '@/modules/admin/types'
import { AUJOURDHUI } from '@/shared/utils/periodes'
import { parseISO, subDays } from 'date-fns'
import { dateDesDonnees, horodatage, jourISO, lireDateFrancaise } from '@/shared/utils/dates'

/** « 27 nov. 2026 » : la date d'une donnée écrite maintenant (les données restent en français). */
export const dateDuJour = (d = new Date()) => dateDesDonnees(d)

/**
 * Le jour (AAAA-MM-JJ) d'une ligne du journal : « Aujourd’hui, 10:42 »,
 * « Hier, 16:20 » (par rapport au dernier jour des données) ou
 * « 25 nov. 2026, 14:48 ». `null` si le texte n'est pas reconnu.
 */
export function jourDuJournal(quand: string): string | null {
  const texte = quand.trim().toLowerCase()
  if (texte.startsWith('aujourd')) return AUJOURDHUI
  if (texte.startsWith('hier')) return jourISO(subDays(parseISO(AUJOURDHUI), 1))
  const m = /^(\d{1,2} [^\s,]+ \d{4})/.exec(texte)
  const d = m?.[1] ? lireDateFrancaise(m[1]) : undefined
  return d ? jourISO(d) : null
}

/** Ajoute une ligne au journal d'activité (actions d'équipe, de plateforme, de fonctionnalités). Textes en français, comme les données. */
export async function ajouterAuJournal(entree: Omit<EntreeJournal, 'id' | 'quand'>) {
  await data.create('journal', { ...entree, quand: horodatage() }, 'j')
}
