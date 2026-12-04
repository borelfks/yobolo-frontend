/** Une valeur ramenée à une forme comparable : clés triées, champs absents (`undefined`) retirés. */
function forme(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(forme)
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v)
        .filter(([, x]) => x !== undefined)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, x]) => [k, forme(x)]),
    )
  return v
}

/**
 * Vrai si la saisie d'un formulaire diffère de ce qui est enregistré
 * (comparaison profonde, sans tenir compte de l'ordre des clés). Sert à
 * griser « Enregistrer » et « Annuler » tant qu'il n'y a rien à enregistrer.
 */
export function aChange(saisie: unknown, enregistre: unknown): boolean {
  return JSON.stringify(forme(saisie)) !== JSON.stringify(forme(enregistre))
}
