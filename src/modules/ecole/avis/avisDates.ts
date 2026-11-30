import { dateRelative } from '@/shared/utils/dates'

/** La date d'un avis, calculée au moment où on la lit : « à l'instant », « hier », « il y a 3 jours », « il y a 2 semaines »… */
export const quandAvis = (le: string) => dateRelative(le, { style: 'long', semaine: false })
