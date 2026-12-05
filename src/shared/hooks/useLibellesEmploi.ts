import { useTranslation } from 'react-i18next'
import type { Offre } from '@/shared/types'
import { CONTRATS_A_DUREE } from '@/shared/utils/emploi'
import { fcfa } from '@/shared/utils/format'

/**
 * Les libellés d'une offre, dans la langue choisie (common, emploi.*) : contrat
 * avec sa durée (« CDD · 6 mois »), salaire (« 350 000 – 450 000 FCFA / mois » ;
 * rien quand l'entreprise ne l'a pas saisi), lieu (« Douala, Akwa »). Servent à la personne, à
 * l'entreprise et à l'administration.
 */
export function useLibellesEmploi() {
  const { t } = useTranslation()
  const contrat = (o: Pick<Offre, 'contrat' | 'dureeMois'>) =>
    o.dureeMois && CONTRATS_A_DUREE.includes(o.contrat) ? t('emploi.contratDuree', { contrat: t(`emploi.contrats.${o.contrat}`), count: o.dureeMois }) : t(`emploi.contrats.${o.contrat}`)
  const salaire = (min?: number, max?: number): string | undefined => {
    if (!min && !max) return undefined
    if (min && max && min !== max) return t('emploi.salaireEntre', { min: fcfa(min).replace(/\s*FCFA$/, ''), max: fcfa(max) })
    return t('emploi.salaireMois', { montant: fcfa((min || max)!) })
  }
  const lieu = (o: Pick<Offre, 'ville' | 'quartier'>) => [o.ville, o.quartier].filter(Boolean).join(', ')
  return { contrat, salaire, lieu }
}
