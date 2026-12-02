/** Les onglets des paramètres (segment de l'adresse ; Mon compte n'en a pas). */
export const ONGLETS_PARAMETRES = ['compte', 'securite', 'notifications', 'preferences', 'plateforme', 'journal'] as const
export type OngletParametres = (typeof ONGLETS_PARAMETRES)[number]

export function estOngletParametres(v: string | undefined): v is OngletParametres {
  return ONGLETS_PARAMETRES.some((o) => o === v)
}

/** Le navigateur et le système de cette visite (« Chrome », « Windows ») : la session actuelle. */
export function appareilActuel(agent = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  const navigateur = /Edg\//.test(agent) ? 'Edge' : /OPR\//.test(agent) ? 'Opera' : /Firefox\//.test(agent) ? 'Firefox' : /Chrome\//.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : null
  const systeme = /iPhone|iPad/.test(agent) ? 'iPhone' : /Android/.test(agent) ? 'Android' : /Windows/.test(agent) ? 'Windows' : /Mac OS X/.test(agent) ? 'macOS' : /Linux/.test(agent) ? 'Linux' : null
  return { navigateur, systeme, mobile: systeme === 'iPhone' || systeme === 'Android' }
}
