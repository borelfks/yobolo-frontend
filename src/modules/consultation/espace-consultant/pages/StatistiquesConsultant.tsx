import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { parseISO, subDays } from 'date-fns'
import { CourbeVisites } from '@/modules/ecole/espace-pro/components/statistiques/BlocsStatistiques'
import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { PARTS_REVENUS, repartitionDesRevenus } from '@/modules/consultation/espace-consultant/espaceRevenus'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BarresHorizontales } from '@/shared/blocs/Barres'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { ChoixPeriode } from '@/shared/blocs/ChoixPeriode'
import { MessagePage } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import type { TypeClient, TypeService } from '@/shared/types'
import { formaterDate, jourISO } from '@/shared/utils/dates'
import { fcfa, num, pct } from '@/shared/utils/format'
import { points, type Periode } from '@/shared/utils/periodes'

const TYPES_CLIENT: TypeClient[] = ['personne', 'entreprise', 'ecole', 'consultant']

/**
 * « Statistiques » du consultant (canevas, page 9), sur la période choisie :
 * vues de sa page (mesurées), demandes reçues et taux d'acceptation, revenus
 * nets, consultations, formations et packs réservés, note ; la courbe des vues
 * de sa page ; les services les plus réservés (barres), la répartition des
 * revenus (anneau), ses clients par type (colonnes). Tout est calculé.
 */
export function StatistiquesConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={3} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('consultant', { keyPrefix: 'statistiques' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const [periode, setPeriode] = useState<Periode>('30')
  const [maintenant] = useState(() => new Date())
  const depuis = subDays(maintenant, Number(periode))
  const dans = (iso: string) => parseISO(iso) >= depuis
  const sesVues = useCollection('evenements').filter((e) => e.type === 'vueConsultant' && e.etablissementId === moi?.id && dans(e.le))
  const vues = sesVues.length
  const services = useCollection('servicesConsultant').filter((s) => s.expertId === moi?.id)
  const demandes = useCollection('demandesConsultation').filter((d) => d.expertId === moi?.id && dans(d.le))
  const tousRdv = useCollection('rendezVous').filter((r) => r.expertId === moi?.id)
  const rendezVous = tousRdv.filter((r) => r.statut !== 'annule' && !r.missionId && dans(r.le))
  const missions = useCollection('missions').filter((m) => m.expertId === moi?.id)
  const paiements = useCollection('paiementsConsultation').filter((p) => p.expertId === moi?.id && p.statut === 'paye' && dans(p.le))
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === moi?.id)
  // Les places réservées aux sessions de ses formations sur la période.
  const inscriptions = useCollection('inscriptionsFormation').filter((i) => i.expertId === moi?.id && dans(i.le))
  const placesDe = (serviceId: string) => inscriptions.filter((i) => i.serviceId === serviceId).reduce((n, i) => n + (i.places || 1), 0)
  if (!moi) return <MessagePage type="404" />

  const typeDe = (serviceId?: string): TypeService | undefined => services.find((s) => s.id === serviceId)?.type
  const repondues = demandes.filter((d) => d.statut !== 'envoyee')
  const acceptees = repondues.filter((d) => d.statut === 'acceptee' || d.statut === 'mission')
  const note = avis.length ? Math.round((avis.reduce((n, a) => n + a.note, 0) / avis.length) * 10) / 10 : 0
  const net = paiements.reduce((n, p) => n + p.montant - p.commission, 0)
  const nb = (type: TypeService) => rendezVous.filter((r) => typeDe(r.serviceId) === type).length
  const chiffres: Chiffre[] = [
    { nom: t('vues'), valeur: num(vues) },
    { nom: t('demandes'), valeur: num(demandes.length) },
    { nom: t('taux'), valeur: repondues.length ? pct(acceptees.length / repondues.length) : '—' },
    { nom: t('revenus'), valeur: fcfa(net) },
    { nom: t('consultations'), valeur: num(nb('consultation')) },
    { nom: t('formations'), valeur: num(nb('formation') + inscriptions.reduce((n, i) => n + (i.places || 1), 0)) },
    { nom: t('packs'), valeur: num(nb('pack')) },
    { nom: t('note'), valeur: avis.length ? `${num(note)} / 5` : '—', detail: avis.length ? t('avis', { count: avis.length }) : undefined },
  ]
  // Les services les plus réservés sur la période.
  const plusReserves = services
    .map((s) => ({ nom: s.titre, valeur: rendezVous.filter((r) => r.serviceId === s.id).length + placesDe(s.id) }))
    .filter((l) => l.valeur > 0)
    .sort((a, b) => b.valeur - a.valeur)
    .slice(0, 5)
  // Les revenus par type : consultations, formations, packs (rendez-vous) et missions (un seul calcul avec Revenus & Paiements).
  const parts = repartitionDesRevenus(paiements, tousRdv, services)
  const repartition = PARTS_REVENUS.map((p) => ({ nom: p === 'mission' ? t('missions') : tc(`consultation.typesServicePluriel.${p}`), valeur: parts[p] }))
  // Ses clients par type (tous ceux qui l'ont consulté).
  const clients = new Map<string, TypeClient>()
  for (const r of tousRdv) clients.set(r.clientCompteId, r.clientType)
  for (const m of missions) clients.set(m.clientCompteId, m.clientType)
  for (const d of demandes) clients.set(d.clientCompteId, d.clientType)
  for (const i of inscriptions) clients.set(i.compteId, i.clientType)
  // La courbe des vues de sa page : par jour, par semaine au-delà de 30 jours.
  const courbe = points(periode, (jour) => sesVues.filter((e) => jourISO(parseISO(e.le)) === jour).length, jourISO(maintenant)).map((p) => ({ date: p.semaine ? t('semaineDu', { date: formaterDate(p.date, 'jourMois') }) : formaterDate(p.date, 'jourMois'), vues: p.valeur }))
  const parType = TYPES_CLIENT.map((type) => ({ nom: tc(`consultation.typesClient.${type}`), valeur: [...clients.values()].filter((x) => x === type).length })).filter((l) => l.valeur > 0)
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button data-imprimer="non" variant="outline" onClick={() => window.print()}>
            {t('exporter')}
          </Button>
        }
      />
      <ChoixPeriode valeur={periode} onChange={setPeriode} />
      <CartePro titre={t('chiffres')} titreMasque>
        <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
      </CartePro>
      <CartePro titre={t('courbe')} action={<span className="text-xs text-muted-foreground">{t(Number(periode) > 30 ? 'parSemaine' : 'parJour')}</span>}>
        {vues === 0 ? <p className="py-2 text-sm text-muted-foreground">{t('aucuneVue')}</p> : <CourbeVisites points={courbe} enteteDate={t(Number(periode) > 30 ? 'semaine' : 'jour')} />}
      </CartePro>
      <div className="grid gap-2 lg:grid-cols-2">
        <BarresHorizontales id="stat-services" titre={t('plusReserves')} lignes={plusReserves.length ? plusReserves : [{ nom: t('aucuneReservation'), valeur: 0, note: '—' }]} unite={t('reservations')} />
        <BarresHorizontales id="stat-revenus" forme="anneau" titre={t('repartition')} lignes={repartition} unite="FCFA" />
      </div>
      <BarresHorizontales id="stat-clients" forme="colonnes" titre={t('clients')} lignes={parType} />
    </div>
  )
}
