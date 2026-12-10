import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isSameDay } from 'date-fns'
import { CalendarX } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'

/**
 * Choisir un créneau libre (ou plusieurs, `max`) : les jours qui en ont, en
 * pilules qui défilent, puis les heures du jour choisi. Réserver, demander
 * une consultation (jusqu'à 3 créneaux souhaités), reporter, accepter une demande.
 */
export function ChoixCreneau({ creneaux, valeur, onChange, max = 1, invalide }: { creneaux: { jour: Date; heures: Date[] }[]; valeur: string[]; onChange: (v: string[]) => void; max?: number; invalide?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'creneau' })
  const premierChoisi = creneaux.find((c) => valeur.some((v) => isSameDay(new Date(v), c.jour)))
  const [jour, setJour] = useState(() => (premierChoisi ?? creneaux[0])?.jour.toISOString())
  if (creneaux.length === 0)
    return (
      <p className="flex items-center gap-2 rounded-md border border-border bg-muted px-3 py-3 text-sm text-muted-foreground">
        <CalendarX className="size-5 shrink-0" aria-hidden />
        {t('aucun')}
      </p>
    )
  const duJour = creneaux.find((c) => c.jour.toISOString() === jour) ?? creneaux[0]!
  const choisir = (iso: string) => {
    if (valeur.includes(iso)) return onChange(valeur.filter((v) => v !== iso))
    onChange(max === 1 ? [iso] : valeur.length < max ? [...valeur, iso] : valeur)
  }
  return (
    <div className={cn('flex flex-col gap-3', invalide && 'rounded-md ring-2 ring-destructive ring-offset-2')}>
      <div role="group" aria-label={t('jours')} className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {creneaux.map((c) => {
          const actif = c.jour.toISOString() === duJour.jour.toISOString()
          const nb = valeur.filter((v) => isSameDay(new Date(v), c.jour)).length
          return (
            <button
              key={c.jour.toISOString()}
              type="button"
              aria-pressed={actif}
              onClick={() => setJour(c.jour.toISOString())}
              className={cn('flex min-w-[76px] flex-none flex-col items-center rounded-lg border px-3 py-2 text-sm transition-colors', actif ? 'border-primary bg-primary-wash text-primary-strong' : 'border-border bg-card text-foreground hover:bg-accent')}
            >
              <span className="text-xs font-semibold capitalize">{formaterDate(c.jour, 'jourSemaine')}</span>
              <b className="text-base">{formaterDate(c.jour, 'jourMois')}</b>
              <span className="text-legende text-muted-foreground">{nb ? t('choisis', { count: nb }) : t('libres', { count: c.heures.length })}</span>
            </button>
          )
        })}
      </div>
      <div role="group" aria-label={t('heures', { jour: formaterDate(duJour.jour, 'longue') })} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {duJour.heures.map((h) => {
          const iso = h.toISOString()
          const choisi = valeur.includes(iso)
          return (
            <button key={iso} type="button" aria-pressed={choisi} onClick={() => choisir(iso)} className={cn('h-10 rounded-full border text-sm font-bold transition-colors', choisi ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:border-primary hover:text-primary')}>
              {formaterDate(h, 'heure')}
            </button>
          )
        })}
      </div>
      {max > 1 && <p className="text-xs text-muted-foreground">{t('max', { count: max, n: valeur.length })}</p>}
    </div>
  )
}
