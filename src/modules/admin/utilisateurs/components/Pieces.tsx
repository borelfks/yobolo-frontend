import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CarteSection } from '@/shared/blocs/Cartes'
import { formaterDate } from '@/shared/utils/dates'

/** La décision de l'équipe sur une inscription vérifiée (entreprise, consultant) : son badge, sa date, son effet, le motif d'un refus. */
export function CarteDecision({ badge, decideeLe, decideePar, effet, motif }: { badge: ReactNode; decideeLe?: string; decideePar?: string; effet: string; motif?: string }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprise.documents' })
  return (
    <CarteSection titre={t('validation')}>
      <p className="text-sm text-muted-foreground">{t('validationAide')}</p>
      <div className="flex flex-wrap items-center gap-2">
        {badge}
        {decideeLe && <span className="text-meta text-muted-foreground">{t('decidee', { date: formaterDate(decideeLe, 'moyenne'), par: decideePar ?? '—' })}</span>}
      </div>
      <p className="text-sm">{effet}</p>
      {motif && <p className="text-sm text-muted-foreground">{t('motif', { motif })}</p>}
    </CarteSection>
  )
}

export { RangeePiece } from '@/shared/blocs/RangeePiece'
