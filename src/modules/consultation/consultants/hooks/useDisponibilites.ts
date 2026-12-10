import { useState } from 'react'
import { useCollection } from '@/data'
import { disponibiliteDe, occupe } from '@/shared/utils/reservations'

/**
 * La disponibilité de chaque consultant (« Disponible aujourd’hui », « cette
 * semaine », « la semaine prochaine ») : son prochain créneau libre, calculé
 * avec ses disponibilités et ses rendez-vous. Pour la liste « Consultation ».
 */
export function useDisponibilites() {
  const dispos = useCollection('disponibilitesConsultant')
  const rendezVous = useCollection('rendezVous').filter(occupe)
  const [maintenant] = useState(() => new Date())
  return (expertId: string) =>
    disponibiliteDe(
      dispos.find((d) => d.id === expertId),
      rendezVous.filter((r) => r.expertId === expertId),
      maintenant,
    )
}
