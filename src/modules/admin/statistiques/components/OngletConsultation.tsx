import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { subDays } from 'date-fns'
import { useCollection } from '@/data'
import { useExperts, useVisibles } from '@/data/hooks'
import { BarresHorizontales } from '@/shared/blocs/Barres'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import type { ModeIntervention, TypeClient, TypeService } from '@/shared/types'
import { MODES_INTERVENTION, TYPES_SERVICE } from '@/shared/utils/consultation'
import { fcfa, num } from '@/shared/utils/format'
import type { Periode } from '@/shared/utils/periodes'

const TYPES_CLIENT: TypeClient[] = ['personne', 'entreprise', 'ecole', 'consultant']

/**
 * Onglet Consultation des statistiques (canevas, page 9) : consultants
 * vérifiés, demandes, rendez-vous, places de formation, missions, ce que les
 * clients ont payé (dont la part de YIBOLO), services publiés, note moyenne ; les clients par type, les
 * rendez-vous par mode, les services par type, les consultants les plus demandés.
 */
export function OngletConsultation({ periode }: { periode: Periode }) {
  const { t } = useTranslation('admin-statistiques', { keyPrefix: 'consultation' })
  const { t: tc } = useTranslation()
  const [maintenant] = useState(() => new Date())
  const debut = subDays(maintenant, Number(periode)).getTime()
  const dans = (le: string) => new Date(le).getTime() >= debut
  const consultants = useExperts()
  const demandes = useCollection('demandesConsultation').filter((d) => dans(d.le))
  const rendezVous = useCollection('rendezVous').filter((r) => dans(r.le) && !r.missionId)
  const missions = useCollection('missions')
  const paiements = useCollection('paiementsConsultation').filter((p) => p.statut === 'paye' && dans(p.le))
  const services = useVisibles('servicesConsultant').filter((s) => s.actif)
  const avis = useVisibles('avisConsultants')
  const inscriptions = useCollection('inscriptionsFormation').filter((i) => dans(i.le))
  const paye = paiements.reduce((n, p) => n + p.montant, 0)
  const part = paiements.reduce((n, p) => n + p.commission, 0)
  const note = avis.length ? Math.round((avis.reduce((n, a) => n + a.note, 0) / avis.length) * 10) / 10 : 0
  const clients = new Map<string, TypeClient>()
  for (const x of [...demandes, ...rendezVous, ...missions]) clients.set(x.clientCompteId, x.clientType)
  for (const i of inscriptions) clients.set(i.compteId, i.clientType)
  const parType = TYPES_CLIENT.map((type) => ({ nom: tc(`consultation.typesClient.${type}`), valeur: [...clients.values()].filter((x) => x === type).length }))
  const actifs = rendezVous.filter((r) => r.statut !== 'annule')
  const parMode = MODES_INTERVENTION.map((m: ModeIntervention) => ({ nom: tc(`consultation.modesCourts.${m}`), valeur: actifs.filter((r) => r.mode === m).length }))
  const parService = TYPES_SERVICE.map((ty: TypeService) => ({ nom: tc(`consultation.typesServicePluriel.${ty}`), valeur: services.filter((s) => s.type === ty).length }))
  const plusDemandes = consultants
    .map((x) => ({ nom: x.nom, valeur: demandes.filter((d) => d.expertId === x.id).length + actifs.filter((r) => r.expertId === x.id).length + inscriptions.filter((i) => i.expertId === x.id).length }))
    .filter((l) => l.valeur > 0)
    .sort((a, b) => b.valeur - a.valeur)
    .slice(0, 5)
  return (
    <div className="flex flex-col gap-3">
      <Grille colonnes="quatre">
        <TuileChiffre nom={t('consultants')} valeur={num(consultants.length)} />
        <TuileChiffre nom={t('demandes')} valeur={num(demandes.length)} detail={t('aTraiter', { count: demandes.filter((d) => d.statut === 'envoyee').length })} />
        <TuileChiffre nom={t('rendezVous')} valeur={num(actifs.length)} detail={t('annules', { count: rendezVous.length - actifs.length })} />
        <TuileChiffre nom={t('formations')} valeur={num(inscriptions.reduce((n, i) => n + (i.places || 1), 0))} detail={t('inscriptions', { count: inscriptions.length })} />
        <TuileChiffre nom={t('missions')} valeur={num(missions.length)} detail={t('enCours', { count: missions.filter((m) => m.statut === 'enCours').length })} />
        <TuileChiffre nom={t('paye')} valeur={fcfa(paye)} detail={t('dontPart', { montant: fcfa(part) })} />
        <TuileChiffre nom={t('services')} valeur={num(services.length)} />
        <TuileChiffre nom={t('note')} valeur={avis.length ? `${num(note)} / 5` : '—'} detail={t('avis', { count: avis.length })} />
      </Grille>
      <div className="grid gap-3 lg:grid-cols-2">
        <BarresHorizontales id="cs-clients" forme="anneau" titre={t('clients')} lignes={parType} total={clients.size || undefined} />
        <BarresHorizontales id="cs-modes" forme="colonnes" titre={t('modes')} lignes={parMode} total={actifs.length || undefined} unite={t('rdvUnite')} />
        <BarresHorizontales id="cs-services" titre={t('servicesType')} lignes={parService} unite={t('servicesUnite')} />
        <BarresHorizontales id="cs-plus" titre={t('plusDemandes')} lignes={plusDemandes.length ? plusDemandes : [{ nom: t('aucun'), valeur: 0, note: '—' }]} />
      </div>
    </div>
  )
}
