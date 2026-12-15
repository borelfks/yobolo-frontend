import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarDays, Clock, MapPin, MonitorPlay, NotebookPen } from 'lucide-react'
import type { Entretien } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'

/** Une ligne d'information : son icône, son nom, sa valeur. */
function Ligne({ icone, nom, children }: { icone: ReactNode; nom: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 border-t border-border py-3 text-sm first:border-t-0 [&>svg]:mt-0.5 [&>svg]:size-[18px] [&>svg]:shrink-0 [&>svg]:text-primary">
      {icone}
      <span className="w-24 shrink-0 text-muted-foreground">{nom}</span>
      <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere] whitespace-pre-line text-foreground">{children}</span>
    </div>
  )
}

/** Les détails d'un entretien : format, date, heure, adresse (présentiel), note ; chez l'entreprise et chez le candidat (un seul code). */
export function FaitsEntretien({ e }: { e: Entretien }) {
  const { t } = useTranslation('common', { keyPrefix: 'emploi.entretiens' })
  const { t: tc } = useTranslation()
  return (
    <div className="flex flex-col">
      <Ligne icone={e.format === 'enLigne' ? <MonitorPlay aria-hidden /> : <MapPin aria-hidden />} nom={t('faits.format')}>
        {tc(`emploi.entretiens.formats.${e.format}`)}
      </Ligne>
      <Ligne icone={<CalendarDays aria-hidden />} nom={t('faits.date')}>
        {formaterDate(e.quand, 'longue')}
      </Ligne>
      <Ligne icone={<Clock aria-hidden />} nom={t('faits.heure')}>
        {formaterDate(e.quand, 'heure')}
      </Ligne>
      {e.format === 'presentiel' && e.adresse && (
        <Ligne icone={<MapPin aria-hidden />} nom={t('faits.adresse')}>
          {e.adresse}
        </Ligne>
      )}
      {e.note && (
        <Ligne icone={<NotebookPen aria-hidden />} nom={t('faits.note')}>
          {e.note}
        </Ligne>
      )}
    </div>
  )
}
