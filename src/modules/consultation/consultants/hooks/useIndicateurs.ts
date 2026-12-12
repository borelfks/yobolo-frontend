import { useTranslation } from 'react-i18next'
import { differenceInMinutes, parseISO } from 'date-fns'
import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'

/**
 * Les indicateurs de performance d'un consultant (page publique) : missions
 * réalisées (consultations et missions terminées), part de clients satisfaits
 * (avis de 4 ou 5 étoiles) et délai moyen de réponse aux demandes et aux devis
 * (minutes). Tout vient de la base ; un chiffre qu'elle ne connaît pas reste indéfini.
 */
export function useIndicateurs(expertId?: string) {
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === expertId && !r.missionId && r.statut === 'termine')
  const missions = useCollection('missions').filter((m) => m.expertId === expertId && m.statut === 'terminee')
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === expertId)
  const demandes = useCollection('demandesConsultation').filter((d) => d.expertId === expertId && d.repondueLe)
  const devis = useCollection('devisConsultant').filter((d) => d.expertId === expertId && d.envoyeLe)
  const demandesDevis = useCollection('demandesDevis')
  const delais = [
    ...demandes.map((d) => differenceInMinutes(parseISO(d.repondueLe!), parseISO(d.le))),
    ...devis.flatMap((d) => {
      const dd = demandesDevis.find((x) => x.id === d.demandeDevisId)
      return dd ? [differenceInMinutes(parseISO(d.envoyeLe!), parseISO(dd.le))] : []
    }),
  ].filter((m) => m >= 0)
  return {
    realisees: rendezVous.length + missions.length,
    satisfaits: avis.length ? Math.round((avis.filter((a) => a.note >= 4).length / avis.length) * 100) : undefined,
    delaiReponse: delais.length ? Math.round(delais.reduce((n, m) => n + m, 0) / delais.length) : undefined,
  }
}

/** Un délai en minutes, dit simplement : « 45 min », « 6 h », « 2 jours ». */
export function useDelaiLisible() {
  const { t } = useTranslation()
  return (m: number) => (m < 60 ? t('consultation.duree.minutes', { n: m }) : m < 48 * 60 ? t('consultation.duree.heures', { n: Math.round(m / 60) }) : t('consultation.duree.jours', { count: Math.round(m / 1440) }))
}
