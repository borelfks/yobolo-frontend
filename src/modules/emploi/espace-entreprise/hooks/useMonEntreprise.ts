import { useState } from 'react'
import { startOfDay } from 'date-fns'
import { useCandidaturesEntreprise, useEntreprise, useNomsDomaines, useOffresEntreprise } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'

/**
 * L'entreprise du compte connecté (espace entreprise) : elle, ses offres, ses
 * candidatures, le nom de son domaine d’activité, et si elle peut publier (validée par
 * YIBOLO). `aujourdhui` : le début du jour, pour l'état des offres.
 */
export function useMonEntreprise() {
  const { account } = useSession()
  const entreprise = useEntreprise(account?.entrepriseId)
  const offres = useOffresEntreprise(entreprise?.id)
  const candidatures = useCandidaturesEntreprise(entreprise?.id)
  // Les noms de ses domaines, même ceux que l'admin a désactivés depuis.
  const domaine = useNomsDomaines()(entreprise?.domaines).join(', ')
  const [aujourdhui] = useState(() => startOfDay(new Date()))
  return { entreprise, offres, candidatures, domaine, aujourdhui, peutPublier: entreprise?.statut === 'Validée' }
}
