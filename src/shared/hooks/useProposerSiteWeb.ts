import { useState } from 'react'
import { useCollection } from '@/data'

/** Le sujet d'une demande de site web à l'assistance (donnée, en français). */
export const SUJET_SITE_WEB = 'Création d’un site web'

/**
 * Quand proposer « Vous n’avez pas encore de site web ? » (école, entreprise) :
 * après un enregistrement du profil sans site web, une fois par visite, jamais
 * après une demande déjà envoyée par ce compte.
 */
export function useProposerSiteWeb(compteId?: string) {
  const demandes = useCollection('demandesAssistance')
  const [ouverte, setOuverte] = useState(false)
  const [deja, setDeja] = useState(false)
  return {
    ouverte,
    fermer: () => setOuverte(false),
    /** À appeler après l'enregistrement, avec le site web enregistré. */
    proposer: (site?: string) => {
      const dejaDemande = !!compteId && demandes.some((d) => d.compteId === compteId && d.sujet === SUJET_SITE_WEB)
      if (!site?.trim() && !dejaDemande && !deja) {
        setOuverte(true)
        setDeja(true)
      }
    },
  }
}
