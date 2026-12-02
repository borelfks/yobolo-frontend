import { useSyncExternalStore } from 'react'

/** Suit une requête média (vraie ou fausse), mise à jour quand la fenêtre change de taille. */
function useRequeteMedia(requete: string) {
  return useSyncExternalStore(
    (rappel) => {
      const m = window.matchMedia(requete)
      m.addEventListener('change', rappel)
      return () => m.removeEventListener('change', rappel)
    },
    () => window.matchMedia(requete).matches,
    () => false,
  )
}

/** Vrai sur un écran de téléphone (moins de 768 px) : certaines planches du canevas changent de forme, pas seulement de taille. */
export function useEstMobile() {
  return useRequeteMedia('(max-width: 767px)')
}

/** Vrai sous 1024 px (téléphone et tablette) : le menu de l'administration passe dans un tiroir, pour laisser toute la largeur aux tableaux. */
export function useMenuEnTiroir() {
  return useRequeteMedia('(max-width: 1023px)')
}
