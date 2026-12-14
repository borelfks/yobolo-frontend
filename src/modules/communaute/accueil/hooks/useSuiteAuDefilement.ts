import { useEffect, useRef } from 'react'

/** La marge sous l'écran où la suite se charge déjà : on ne la voit jamais arriver. */
const AVANCE = '600px'

/**
 * La suite du fil se charge toute seule quand on approche du bas (décision
 * du 2026-12-14 : plus de clic sur « Afficher plus »). L'observateur est
 * refait à chaque nouvelle tranche : si le repère est encore visible (fil
 * court, grand écran), la tranche suivante vient aussitôt.
 * `actif` faux (la suite a échoué) : on attend « Réessayer ». Rend le repère à poser sous le fil, et `possible` : faux si le navigateur
 * ne sait pas observer (le bouton reste alors).
 */
export function useSuiteAuDefilement(onSuite: () => void, cle: number, actif = true) {
  const repere = useRef<HTMLDivElement>(null)
  const possible = typeof IntersectionObserver !== 'undefined'
  // Le dernier `onSuite`, sans refaire l'observateur à chaque affichage.
  const rappel = useRef(onSuite)
  useEffect(() => {
    rappel.current = onSuite
  })
  useEffect(() => {
    const el = repere.current
    if (!el || !possible || !actif) return
    const obs = new IntersectionObserver(([e]) => e?.isIntersecting && rappel.current(), { rootMargin: `0px 0px ${AVANCE} 0px` })
    obs.observe(el)
    return () => obs.disconnect()
  }, [cle, possible, actif])
  return { repere, possible }
}
