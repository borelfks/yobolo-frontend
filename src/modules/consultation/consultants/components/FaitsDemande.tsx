import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import { useNomsDomaines } from '@/data/hooks'
import { Fait } from '@/shared/blocs/Fiche'
import type { DemandeConsultation } from '@/shared/types'
import type { DUREES_DEMANDE } from '@/shared/utils/consultation'
import type { BUDGETS_DEMANDE } from '@/shared/utils/reservations'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'

/**
 * Ce que dit une demande de consultation ou de devis (client et consultant, un seul code) :
 * genre, domaine, type de prestation, service, mode, durée, budget ; pour un devis,
 * objectif, résultats attendus, période et moments ; le paiement d'une demande payée à l'envoi.
 * `children` : les faits propres au lecteur (référence, client, date), en tête.
 */
export function FaitsDemande({ d, children, className }: { d: DemandeConsultation; children?: ReactNode; className?: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'faitsDemande' })
  const { t: tc } = useTranslation()
  const service = useCollection('servicesConsultant').find((s) => s.id === d.serviceId)
  const paiement = useCollection('paiementsConsultation').find((p) => p.id === d.paiementId)
  const noms = useNomsDomaines()
  const devis = d.genre === 'devis'
  return (
    <div className={cn('grid gap-2.5 sm:grid-cols-2', className)}>
      {children}
      <Fait libelle={t('genre')} valeur={tc(`consultation.genresDemande.${devis ? 'devis' : 'consultation'}`)} />
      {d.domaine && <Fait libelle={t('domaine')} valeur={noms([d.domaine]).join(', ') || '—'} />}
      {d.prestation && <Fait libelle={t('prestation')} valeur={tc(`consultation.prestationsService.${d.prestation}`)} />}
      {service && <Fait libelle={t('service')} valeur={service.titre} />}
      <Fait libelle={t('mode')} valeur={tc(`consultation.modes.${d.mode}`)} />
      {d.duree && <Fait libelle={devis ? t('dureeEstimee') : t('duree')} valeur={tc(`consultation.dureesDemande.${d.duree as (typeof DUREES_DEMANDE)[number]}`)} />}
      {d.budget && <Fait libelle={t('budget')} valeur={tc(`consultation.budgets.${d.budget as (typeof BUDGETS_DEMANDE)[number]}`) + (d.negociable ? ` · ${t('negociable')}` : '')} />}
      {d.objectif && <Fait libelle={t('objectif')} valeur={tc(`consultation.objectifs.${d.objectif}`)} />}
      {d.resultats && d.resultats.length > 0 && <Fait libelle={t('resultats')} valeur={d.resultats.map((r) => tc(`consultation.resultats.${r}`)).join(' · ')} />}
      {d.periode && <Fait libelle={t('periode')} valeur={t('periodeValeur', { du: formaterDate(d.periode.du, 'abregee'), au: formaterDate(d.periode.au, 'abregee') })} />}
      {d.moments && d.moments.length > 0 && <Fait libelle={t('moments')} valeur={d.moments.map((m) => tc(`consultation.moments.${m}`)).join(' · ')} />}
      {paiement && (
        <Fait
          libelle={t('paiement')}
          valeur={paiement.statut === 'rembourse' ? t('rembourse', { montant: fcfa(paiement.montant) }) : t('paye', { montant: fcfa(paiement.montant), moyen: tc(`consultation.moyens.${paiement.moyen}`) })}
        />
      )}
    </div>
  )
}
