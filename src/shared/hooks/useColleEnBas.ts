import { useEffect, useRef, useState } from 'react'

/**
 * Vrai tant qu'un élément `sticky` placé à `-bottom-px` est collé au bas de
 * l'écran (le contenu défile encore dessous) : collé, son dernier pixel sort de
 * l'écran ; à sa place, il est tout entier visible. Sert au pied des
 * formulaires, discret quand il est à sa place, marqué quand il flotte.
 */
export function useColleEnBas<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [colle, setColle] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(
      ([e]) => {
        const bas = e.rootBounds?.bottom ?? window.innerHeight
        setColle(e.isIntersecting && e.intersectionRatio < 1 && e.boundingClientRect.bottom > bas)
      },
      { threshold: [0, 1] },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return { ref, colle }
}
