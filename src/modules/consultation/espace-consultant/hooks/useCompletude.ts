import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'
import type { Expert } from '@/shared/types'
import { ROUTES } from '@/shared/utils/routes'

/**
 * La complétude du profil d'un consultant (tableau de bord, « Mon profil ») :
 * photo, « À propos de moi », une expertise vérifiée, une expérience, un service
 * en ligne, ses disponibilités ; chaque étape mène là où on la complète.
 */
export function useCompletude(moi?: Expert) {
  const services = useVisibles('servicesConsultant').filter((s) => s.expertId === moi?.id && s.actif)
  const expertises = useCollection('expertisesConsultant').filter((e) => e.expertId === moi?.id && e.statut === 'Validée')
  const experiences = useCollection('experiencesConsultant').filter((e) => e.expertId === moi?.id)
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === moi?.id)
  const etapes = [
    { id: 'photo', faite: !!moi?.photo, vers: ROUTES.espaceConsultant.profil('informations') },
    { id: 'apropos', faite: !!moi?.apropos, vers: ROUTES.espaceConsultant.profil('informations') },
    { id: 'expertise', faite: expertises.length > 0, vers: ROUTES.espaceConsultant.nouvelleExpertise },
    { id: 'experience', faite: experiences.length > 0, vers: ROUTES.espaceConsultant.profil('experiences') },
    { id: 'service', faite: services.length > 0, vers: ROUTES.espaceConsultant.nouveauService() },
    { id: 'disponibilites', faite: !!dispo, vers: ROUTES.espaceConsultant.disponibilites },
  ] as const
  const restantes = etapes.filter((e) => !e.faite)
  return { etapes, restantes, prochaine: restantes[0], pct: Math.round(((etapes.length - restantes.length) / etapes.length) * 100) }
}
