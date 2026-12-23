import { useTranslation } from 'react-i18next'
import type { ServiceConsultant } from '@/shared/types'
import { dureeEnClair } from '@/shared/utils/consultation'
import { fcfa } from '@/shared/utils/format'

/**
 * Les textes d'un service, communs à la page publique et à l'espace du
 * consultant : son type (« Audit / Contrôle », « Séminaire », « Pack »), sa
 * durée (« 1 h 30 » s'écrit « 90 min ») et son prix selon la tarification.
 */
export function useTextesService() {
  const { t } = useTranslation('consultation', { keyPrefix: 'service' })
  const { t: tc } = useTranslation()
  const duree = (minutes: number) => {
    const d = dureeEnClair(minutes)
    return d.cle === 'jours' ? tc('consultation.duree.jours', { count: d.n }) : tc(`consultation.duree.${d.cle}`, { n: d.n })
  }
  const type = (s: Pick<ServiceConsultant, 'type' | 'format' | 'prestation'>) =>
    s.type === 'formation' ? tc(`consultation.formats.${s.format ?? 'formation'}`) : s.type === 'pack' ? tc('consultation.typesService.pack') : s.prestation ? tc(`consultation.prestationsService.${s.prestation}`) : tc('consultation.typesService.consultation')
  const prix = (s: Pick<ServiceConsultant, 'type' | 'tarif' | 'tarification'>) => {
    if (s.tarif === undefined || s.tarification === 'devis') return t('devis')
    if (s.tarif === 0) return t('gratuite')
    const montant = fcfa(s.tarif)
    if (s.type === 'formation') return t('place', { prix: montant })
    if (s.type === 'pack') return t('pack', { prix: montant })
    return s.tarification === 'heure' ? t('heure', { prix: montant }) : t('forfait', { prix: montant })
  }
  // Le prix seul, sous « À partir de » (ligne d'un service, image du client) ; `null` : sur devis ou gratuit, sans « À partir de ».
  const prixSeul = (s: Pick<ServiceConsultant, 'type' | 'tarif' | 'tarification'>) => {
    if (s.tarif === undefined || s.tarification === 'devis' || s.tarif === 0) return null
    return s.type === 'formation' ? t('placeSeule', { prix: fcfa(s.tarif) }) : prix(s)
  }
  const dureeDe = (s: Pick<ServiceConsultant, 'type' | 'duree' | 'dureeMois'>) => (s.type === 'pack' ? tc('consultation.duree.mois', { count: s.dureeMois ?? 1 }) : duree(s.duree ?? 60))
  return { duree, dureeDe, type, prix, prixSeul }
}
