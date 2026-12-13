import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'
import { CalendarX, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'

const JOURS = ['1', '2', '3', '4', '5', '6', '7'] as const

/**
 * Choisir un créneau libre (ou plusieurs, `max`) dans un calendrier du mois
 * (images du client) : les jours qui ont des créneaux libres sont marqués, on
 * clique un jour, puis une ou plusieurs heures de ce jour. Demander une
 * consultation (jusqu'à 3 créneaux souhaités), reporter, accepter une demande,
 * planifier un point d'étape. `vide` : le texte quand aucun créneau n'est libre.
 */
export function ChoixCreneau({ creneaux, valeur, onChange, max = 1, invalide, vide }: { creneaux: { jour: Date; heures: Date[] }[]; valeur: string[]; onChange: (v: string[]) => void; max?: number; invalide?: boolean; vide?: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'creneau' })
  const { t: tc } = useTranslation()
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
    if (valeur.includes(iso)) return onChange(valeur.filter((v) => v !== iso))
    onChange(max === 1 ? [iso] : valeur.length < max ? [...valeur, iso] : valeur)
  }
  return (
    <div className={cn('grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]', invalide && 'rounded-md ring-2 ring-destructive ring-offset-2')}>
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
                aria-label={c ? `${formaterDate(d, 'longue')} · ${nb ? t('choisis', { count: nb }) : t('libres', { count: c.heures.length })}` : formaterDate(d, 'longue')}
                onClick={() => c && setJour(c.jour.toISOString())}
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
            <span aria-hidden className="size-2.5 rounded-sm bg-success-wash ring-1 ring-success-line" /> {t('legendeLibre')}
          </span>
          <span className="flex items-center gap-1">
            <span aria-hidden className="size-2.5 rounded-sm bg-primary" /> {t('legendeChoisi')}
          </span>
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <b className="text-sm text-foreground first-letter:uppercase">{t('creneauxDu', { jour: formaterDate(duJour.jour, 'longue') })}</b>
        <div role="group" aria-label={t('heures', { jour: formaterDate(duJour.jour, 'longue') })} className="grid grid-cols-3 gap-2 md:grid-cols-2">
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
    </div>
  )
}
