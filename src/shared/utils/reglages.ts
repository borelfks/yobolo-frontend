/** Les réglages d'un compte ou d'une organisation (table `parametres`) : valeurs simples rangées par clé (`profil.nom`, `securite.deuxFacteurs`…). */
export type Valeurs = Record<string, string | boolean>


/** Valeur lue dans les réglages : texte enregistré, sinon la valeur de la maquette. */
export function texte(valeurs: Valeurs, cle: string, defaut: string) {
  const v = valeurs[cle]
  return typeof v === 'string' ? v : defaut
}

/** Interrupteur lu dans les réglages : valeur enregistrée, sinon celle de la maquette. */
export function oui(valeurs: Valeurs, cle: string, defaut: boolean) {
  const v = valeurs[cle]
  return typeof v === 'boolean' ? v : defaut
}

/** Ajoute un préfixe aux clés (`nom` → `profil.nom`). */
export function prefixer(prefixe: string, valeurs: Valeurs): Valeurs {
  return Object.fromEntries(Object.entries(valeurs).map(([k, v]) => [`${prefixe}.${k}`, v]))
}

/** Les valeurs d'un préfixe, sans le préfixe (`profil.nom` → `nom`). */
export function sousCles(prefixe: string, valeurs: Valeurs): Valeurs {
  const debut = `${prefixe}.`
  return Object.fromEntries(Object.entries(valeurs).filter(([k]) => k.startsWith(debut)).map(([k, v]) => [k.slice(debut.length), v]))
}
