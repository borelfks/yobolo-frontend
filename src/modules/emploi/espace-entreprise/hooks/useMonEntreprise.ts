import { useState } from 'react'
import { startOfDay } from 'date-fns'
import { useCandidaturesEntreprise, useEntreprise, useOffresEntreprise, useSecteursActivite } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'

/**
 * L'entreprise du compte connecté (espace entreprise) : elle, ses offres, ses
 * candidatures, le nom de son secteur, et si elle peut publier (validée par
 * YIBOLO). `aujourdhui` : le début du jour, pour l'état des offres.
 */
export function useMonEntreprise() {
  const { account } = useSession()
  const entreprise = useEntreprise(account?.entrepriseId)
  const offres = useOffresEntreprise(entreprise?.id)
  const candidatures = useCandidaturesEntreprise(entreprise?.id)
  const secteur = useSecteursActivite().find((s) => s.id === entreprise?.secteur)?.nom
  const [aujourdhui] = useState(() => startOfDay(new Date()))
  return { entreprise, offres, candidatures, secteur, aujourdhui, peutPublier: entreprise?.statut === 'Validée' }
}
