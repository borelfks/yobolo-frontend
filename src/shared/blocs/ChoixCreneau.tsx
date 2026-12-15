import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, setHours, setMinutes, startOfDay, startOfMonth, startOfWeek } from 'date-fns'
import { CalendarX, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'

const JOURS = ['1', '2', '3', '4', '5', '6', '7'] as const

/**
 * Choisir un créneau libre dans un calendrier du mois
 * (images du client) : les jours qui ont des créneaux libres sont marqués, on
 * clique un jour, puis une heure de ce jour. Consultation (demander, reporter,
 * accepter une demande, planifier un point d'étape) et Emploi (programmer un
 * entretien) : un seul code. `vide` : le texte quand aucun créneau n'est libre.
 */
export function ChoixCreneau({ creneaux, valeur, onChange, invalide, vide, heureLibre = false }: { creneaux: { jour: Date; heures: Date[] }[]; valeur: string[]; onChange: (v: string[]) => void; invalide?: boolean; vide?: string; /** L'heure se tape librement (un entretien d'embauche) : `heures` est alors ignoré. */ heureLibre?: boolean }) {
  const { t } = useTranslation('common', { keyPrefix: 'creneau' })
  const { t: tc } = useTranslation()
  const id = useId()
  const premierChoisi = creneaux.find((c) => valeur.some((v) => isSameDay(new Date(v), c.jour)))
  const [jour, setJour] = useState(() => (premierChoisi ?? creneaux[0])?.jour.toISOString())
  const [mois, setMois] = useState(() => startOfMonth((premierChoisi ?? creneaux[0])?.jour ?? new Date()))
  if (creneaux.length === 0)
    return (
      <p className="flex items-center gap-2 rounded-md border border-border bg-muted px-3 py-3 text-sm text-muted-foreground">
        <CalendarX className="size-5 shrink-0" aria-hidden />
        {vide ?? t('aucun')}
      </p>
    )
  const duJour = creneaux.find((c) => c.jour.toISOString() === jour) ?? creneaux[0]!
  const libre = (d: Date) => creneaux.find((c) => isSameDay(c.jour, d))
  const premier = startOfMonth(creneaux[0]!.jour)
  const dernier = startOfMonth(creneaux[creneaux.length - 1]!.jour)
  const jours = eachDayOfInterval({ start: startOfWeek(mois, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(mois), { weekStartsOn: 1 }) })
  const choisir = (iso: string) => {
    onChange(valeur.includes(iso) ? [] : [iso])
  }
  // Heure libre : l'heure tapée (« 14:45 ») sur le jour affiché ; changer de jour garde l'heure.
  const choisie = valeur[0] ? new Date(valeur[0]) : undefined
  const heureTapee = choisie && isSameDay(choisie, duJour.jour) ? format(choisie, 'HH:mm') : ''
  const placer = (d: Date, hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number)
    onChange(hhmm && Number.isFinite(h) && Number.isFinite(m) ? [setMinutes(setHours(startOfDay(d), h!), m!).toISOString()] : [])
  }
  const changerJour = (d: Date) => {
    setJour(d.toISOString())
    if (heureLibre && choisie) placer(d, format(choisie, 'HH:mm'))
  }
  return (
    <div aria-invalid={invalide || undefined} tabIndex={invalide ? -1 : undefined} className={cn('grid gap-4 outline-none md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]', invalide && 'rounded-md ring-2 ring-destructive ring-offset-2')}>
      <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('moisPrecedent')} disabled={mois <= premier} onClick={() => setMois(addMonths(mois, -1))}>
            <ChevronLeft />
          </Button>
          <b className="text-sm text-foreground first-letter:uppercase">{formaterDate(mois, 'moisAnnee')}</b>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('moisSuivant')} disabled={mois >= dernier} onClick={() => setMois(addMonths(mois, 1))}>
            <ChevronRight />
          </Button>
        </div>
        <div role="group" aria-label={t('jours')} className="grid grid-cols-7 gap-1 text-center">
          {JOURS.map((j) => (
            <span key={j} aria-hidden className="py-1 text-xs font-semibold text-muted-foreground">
              {tc(`consultation.jours.${j}`)}
            </span>
          ))}
          {jours.map((d) => {
            const c = libre(d)
            const actif = c && c.jour.toISOString() === duJour.jour.toISOString()
            const nb = valeur.filter((v) => isSameDay(new Date(v), d)).length
            if (!isSameMonth(d, mois)) return <span key={d.toISOString()} aria-hidden />
            return (
              <button
                key={d.toISOString()}
                type="button"
                disabled={!c}
                aria-pressed={!!actif}
                aria-label={c && !heureLibre ? `${formaterDate(d, 'longue')} · ${nb ? t('choisis', { count: nb }) : t('libres', { count: c.heures.length })}` : formaterDate(d, 'longue')}
                onClick={() => c && changerJour(c.jour)}
                className={cn(
                  'relative flex h-9 items-center justify-center rounded-md text-sm transition-colors',
                  !c && 'cursor-default text-muted-foreground/60',
                  c && !actif && 'bg-success-wash font-semibold text-foreground hover:bg-primary-wash',
                  actif && 'bg-primary font-bold text-primary-foreground',
                )}
              >
                {format(d, 'd')}
                {nb > 0 && !actif && <span aria-hidden className="absolute bottom-1 size-1 rounded-full bg-primary" />}
              </button>
            )
          })}
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span aria-hidden className="size-2.5 rounded-sm bg-success-wash ring-1 ring-success-line" /> {heureLibre ? t('legendeJour') : t('legendeLibre')}
          </span>
          <span className="flex items-center gap-1">
            <span aria-hidden className="size-2.5 rounded-sm bg-primary" /> {t('legendeChoisi')}
          </span>
        </p>
      </div>
      {heureLibre ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-heure`} className="text-sm font-bold text-foreground first-letter:uppercase">
            {t('heureDu', { jour: formaterDate(duJour.jour, 'longue') })}
          </label>
          <Input id={`${id}-heure`} type="time" step={300} value={heureTapee} onChange={(e) => placer(duJour.jour, e.target.value)} className="max-w-[180px]" />
          <p className="text-xs text-muted-foreground">{t('heureAide')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <b className="text-sm text-foreground first-letter:uppercase">{t('creneauxDu', { jour: formaterDate(duJour.jour, 'longue') })}</b>
          <div role="group" aria-label={t('heures', { jour: formaterDate(duJour.jour, 'longue') })} className={cn('grid grid-cols-3 gap-2', duJour.heures.length > 8 ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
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
        </div>
      )}
    </div>
  )
}
