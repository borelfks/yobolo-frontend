import type { RouterHistory } from '@tanstack/react-router'

/** PUSH, REPLACE, BACK, FORWARD : l'action que le routeur signale à chaque navigation. */
type HistoryAction = Parameters<Parameters<RouterHistory['subscribe']>[0]>[0]['action']['type']

/*
 * Comment on est arrivé sur la page : un clic (PUSH), une redirection
 * (REPLACE), le retour arrière (BACK). La garde d'un espace s'en sert, comme
 * celle de yibolo-client : seul un clic ou une adresse tapée propose de changer d'espace.
 */

let derniere: HistoryAction | null = null

/** La dernière action de l'historique ; null : la page vient d'être chargée (adresse tapée, rechargement). */
export const derniereAction = () => derniere

/** Suit l'historique du routeur ; rend de quoi arrêter. */
export const suivreHistorique = (history: RouterHistory) =>
  history.subscribe(({ action }) => {
    derniere = action.type
  })

/** Une page chargée sans clic : rechargée, ou rouverte par le retour arrière du navigateur. */
export function chargementSansClic() {
  const [entree] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return entree !== undefined && entree.type !== 'navigate'
}
