/**
 * Après un envoi refusé : fait défiler jusqu'au premier champ en erreur (`aria-invalid`)
 * dans `conteneur` (la page par défaut, une fenêtre sinon) et lui donne le focus.
 * Attend l'affichage des messages d'erreur avant de chercher.
 */
export function allerALErreur(conteneur?: HTMLElement | null) {
  window.requestAnimationFrame(() => {
    const champ = (conteneur ?? document).querySelector<HTMLElement>('[aria-invalid="true"]')
    if (!champ) return
    const doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    champ.scrollIntoView({ block: 'center', behavior: doux ? 'smooth' : 'auto' })
    champ.focus({ preventScroll: true })
  })
}
