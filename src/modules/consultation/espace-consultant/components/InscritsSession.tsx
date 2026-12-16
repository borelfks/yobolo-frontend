import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import { Portrait } from '@/shared/blocs/Rangees'
import type { InscriptionFormation } from '@/shared/types'
import { dateRelative } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'

/**
 * Les inscrits d'une session, pour le consultant (« Sessions de formation ») :
 * qui a payé (personne, entreprise, école), ses places et ses participants,
 * quand il s'est inscrit, ce qu'il a payé.
 */
export function InscritsSession({ liste }: { liste: InscriptionFormation[] }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions' })
  const { t: tc } = useTranslation()
  const comptes = useCollection('comptes')
  if (liste.length === 0) return <p className="mb-3 rounded-md bg-background px-4 py-3 text-sm text-muted-foreground">{t('aucunInscrit')}</p>
  return (
    <ul aria-label={t('listeInscrits')} className="mb-3 flex flex-col rounded-md bg-background px-4">
      {liste.map((i) => {
        const c = comptes.find((x) => x.id === i.compteId)
        return (
          <li key={i.id} className="flex items-center gap-3 border-t border-border py-2.5 first:border-t-0">
            <Portrait src={c?.avatar || undefined} civilite={c?.civilite} taille="petite" />
            <span className="flex min-w-0 flex-1 flex-col">
              <b className="text-sm break-words text-foreground">{i.nom}</b>
              <span className="text-meta text-muted-foreground">
                {tc(`consultation.typesClient.${i.clientType}`)} · {t('places', { count: i.places || 1 })} · {t('inscritLe', { quand: dateRelative(i.le) })}
              </span>
              {i.participants && i.participants.length > 0 && <span className="text-meta [overflow-wrap:anywhere] text-foreground-soft">{t('participants', { noms: i.participants.map((p) => p.nom).join(', ') })}</span>}
            </span>
            <b className="shrink-0 text-sm text-foreground">{i.montant > 0 ? fcfa(i.montant) : t('gratuit')}</b>
          </li>
        )
      })}
    </ul>
  )
}
