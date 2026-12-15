import { useTranslation } from 'react-i18next'
import type { Offre } from '@/shared/types'
import { aUneDuree, estApprentissage } from '@/shared/utils/emploi'
import { fcfa } from '@/shared/utils/format'

/**
 * Les libellés d'une offre, dans la langue choisie (common, emploi.*) : type
 * d'offre, contrat et durée (« Emploi · CDD · 6 mois »), salaire (« 350 000 – 450 000 FCFA / mois » ;
 * rien quand l'entreprise ne l'a pas saisi), lieu (« Douala, Akwa »). Servent à la personne, à
 * l'entreprise et à l'administration.
 */
export function useLibellesEmploi() {
  const { t } = useTranslation()
  const contrat = (o: Pick<Offre, 'contrat' | 'dureeMois' | 'typeEmploi'>) => {
    // Un emploi dit son contrat (« Emploi · CDI ») ; un CDD, un stage, un apprentissage, leur durée.
    const nom = o.contrat === 'Emploi' && o.typeEmploi ? t('emploi.contratType', { contrat: t('emploi.contrats.Emploi'), type: t(`emploi.typesEmploi.${o.typeEmploi}`) }) : t(`emploi.contrats.${o.contrat}`)
    return o.dureeMois && aUneDuree(o) ? t('emploi.contratDuree', { contrat: nom, count: o.dureeMois }) : nom
  }
  const salaire = (min?: number, max?: number): string | undefined => {
    if (!min && !max) return undefined
    if (min && max && min !== max) return t('emploi.salaireEntre', { min: fcfa(min).replace(/\s*FCFA$/, ''), max: fcfa(max) })
    return t('emploi.salaireMois', { montant: fcfa((min || max)!) })
  }
  const lieu = (o: Pick<Offre, 'ville' | 'quartier'>) => [o.ville, o.quartier].filter(Boolean).join(', ')
  /**
   * L'argent d'une offre, ce qu'il y a à dire : le salaire, s'il est saisi
   * (vert) ; pour un apprentissage, ce qu'il coûte à l'apprenti (« 150 000 FCFA
   * la formation », ambre, pour ne pas le confondre avec un salaire) ou
   * « Gratuit » (bleu), jamais de salaire.
   */
  const argent = (o: Pick<Offre, 'contrat' | 'financement' | 'cout' | 'coutPar' | 'salaireMin' | 'salaireMax'>) => {
    const liste: { libelle: string; genre: 'salaire' | 'cout' | 'gratuit' }[] = []
    if (estApprentissage(o) && o.financement === 'payant' && o.cout) liste.push({ libelle: t(o.coutPar === 'mois' ? 'emploi.coutMois' : 'emploi.coutFormation', { montant: fcfa(o.cout) }), genre: 'cout' })
    if (estApprentissage(o) && o.financement === 'gratuit') liste.push({ libelle: t('emploi.gratuit'), genre: 'gratuit' })
    const s = estApprentissage(o) ? undefined : salaire(o.salaireMin, o.salaireMax)
    if (s) liste.push({ libelle: s, genre: 'salaire' })
    return liste
  }
  return { contrat, salaire, lieu, argent }
}
