import { addDays, differenceInCalendarDays, startOfDay } from 'date-fns'
import type { Candidature, ProfilPro } from '@/shared/types'

/*
 * Les chiffres de l'espace entreprise, calculés à partir des candidatures
 * (tableau de bord, page d'une offre) : jamais enregistrés.
 */

/** Au-delà de cette durée, la courbe compte par semaine plutôt que par jour. */
const JOURS_PAR_JOUR = 45

/**
 * Les candidatures reçues du jour `depuis` au jour `jusqua` compris, un point
 * par jour (par semaine au-delà de 45 jours) ; `cumul` : le total atteint à
 * chaque point (« depuis la publication »), sinon celles reçues ce jour-là.
 */
export function serieCandidatures(candidatures: Pick<Candidature, 'le'>[], depuis: Date, jusqua: Date, cumul: boolean) {
  const debut = startOfDay(depuis)
  const jours = Math.max(1, differenceInCalendarDays(jusqua, debut) + 1)
  const pas = jours > JOURS_PAR_JOUR ? 7 : 1
  const instants = candidatures.map((c) => new Date(c.le).getTime())
  return {
    parSemaine: pas === 7,
    points: Array.from({ length: Math.ceil(jours / pas) }, (_, i) => {
      const de = addDays(debut, i * pas)
      const a = addDays(de, pas).getTime()
      const valeur = instants.filter((x) => (cumul || x >= de.getTime()) && x < a).length
      return { le: de, valeur }
    }),
  }
}

/** Les compétences qui reviennent le plus dans les profils professionnels des candidats, avec leur nombre (5 au plus). */
export function competencesFrequentes(candidatures: Pick<Candidature, 'compteId'>[], profils: ProfilPro[], combien = 5) {
  const compte = new Map<string, { nom: string; n: number }>()
  for (const c of candidatures) {
    const p = profils.find((x) => x.compteId === c.compteId)
    for (const nom of new Set(p?.competences.map((x) => x.trim()).filter(Boolean) ?? [])) {
      const cle = nom.toLowerCase()
      compte.set(cle, { nom: compte.get(cle)?.nom ?? nom, n: (compte.get(cle)?.n ?? 0) + 1 })
    }
  }
  return [...compte.values()].sort((a, b) => b.n - a.n || a.nom.localeCompare(b.nom)).slice(0, combien)
}
