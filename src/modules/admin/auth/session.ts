/**
 * La session de l'administrateur : l'identifiant du compte connecté, gardé
 * dans le navigateur (« Se souvenir de moi » : localStorage, sinon le temps de
 * la visite : sessionStorage). Lu sans attendre les données, pour que le
 * routeur puisse rediriger vers la connexion avant d'afficher une page.
 */
const CLE = 'yibolo-admin:session'
const ecouteurs = new Set<() => void>()

function lire(): string | null {
  try {
    return localStorage.getItem(CLE) ?? sessionStorage.getItem(CLE)
  } catch {
    return null
  }
}

let courant = lire()

export function idSession() {
  return courant
}

export function ouvrirSession(id: string, seSouvenir: boolean) {
  try {
    localStorage.removeItem(CLE)
    sessionStorage.removeItem(CLE)
    ;(seSouvenir ? localStorage : sessionStorage).setItem(CLE, id)
  } catch {
    /* stockage bloqué : la session vaut pour cet onglet seulement */
  }
  courant = id
  ecouteurs.forEach((e) => e())
}

export function fermerSession() {
  try {
    localStorage.removeItem(CLE)
    sessionStorage.removeItem(CLE)
  } catch {
    /* rien à effacer */
  }
  courant = null
  ecouteurs.forEach((e) => e())
}

export function abonnerSession(ecouteur: () => void) {
  ecouteurs.add(ecouteur)
  return () => ecouteurs.delete(ecouteur)
}
