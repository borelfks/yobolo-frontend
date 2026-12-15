import { useTranslation } from 'react-i18next'
import { addDays, addMinutes, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, MapPin, Video } from 'lucide-react'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { GENRES_RDV, heureDe, jourOuvert, lienAgenda, rdvDuJour, TEINTES_RDV, type ElementAgenda, type GenreRdv } from '@/modules/consultation/espace-consultant/espaceAgenda'
import { BadgeRendezVous } from '@/shared/blocs/BadgesConsultation'
import { Button } from '@/shared/shadcn/button'
import type { DisponibiliteConsultant } from '@/shared/types'
import { Badge } from '@/shared/shadcn/badge'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'

const JOURS = ['1', '2', '3', '4', '5', '6', '7'] as const

/** Un rendez-vous dans le planning du jour (image du client) : coloré selon son genre, ses heures, son client, son statut. */
function BlocRdv({ r, genre }: { r: ElementAgenda; genre: GenreRdv }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const { t: tc } = useTranslation()
  const { duree } = useTextesService()
  const debut = parseISO(r.quand)
  return (
    <Lien to={lienAgenda(r)} className={cn('flex min-w-0 flex-wrap items-start justify-between gap-2 rounded-md border-l-4 px-3 py-2.5 no-underline transition-shadow hover:shadow-card-hover', TEINTES_RDV[genre].bloc)}>
      <span className="flex min-w-0 flex-col gap-0.5">
        <b className="flex items-center gap-1.5 text-sm break-words text-foreground">
          {r.mode === 'enLigne' ? <Video className="size-4 shrink-0" aria-hidden /> : <MapPin className="size-4 shrink-0" aria-hidden />}
          {r.titre}
        </b>
        <span className="text-meta text-muted-foreground">{r.session ? t('sessionPlaces', { n: r.session.prises, places: r.session.places }) : r.clientNom}</span>
        <span className="text-meta text-muted-foreground">
          {formaterDate(debut, 'heure')} – {formaterDate(addMinutes(debut, r.duree), 'heure')} ({duree(r.duree)}) · {tc(`consultation.modesCourts.${r.mode}`)}
        </span>
      </span>
      {r.session ? <Badge variant="violet">{t('session')}</Badge> : <BadgeRendezVous statut={r.statut} />}
    </Lien>
  )
}

/** La vue « Jour » : les heures de la journée (celles de ses disponibilités), et les rendez-vous à leur heure. */
export function VueJour({ jour, rendezVous, dispo, genreDe }: { jour: Date; rendezVous: ElementAgenda[]; dispo?: DisponibiliteConsultant; genreDe: (r: ElementAgenda) => GenreRdv }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const rdv = rdvDuJour(rendezVous, jour)
  const heuresRdv = rdv.map((r) => parseISO(r.quand).getHours())
  const debut = Math.min(heureDe(dispo?.debut, 8), ...heuresRdv)
  const fin = Math.max(heureDe(dispo?.fin, 18), ...rdv.map((r) => addMinutes(parseISO(r.quand), r.duree).getHours()))
  const heures = Array.from({ length: Math.max(1, fin - debut + 1) }, (_, i) => debut + i)
  return (
    <div className="flex flex-col">
      {rdv.length === 0 && <p className="pb-2 text-sm text-muted-foreground">{t('libreJour')}</p>}
      <ol className="flex flex-col">
        {heures.map((h) => {
          const dansHeure = rdv.filter((r) => parseISO(r.quand).getHours() === h)
          return (
            <li key={h} className="grid min-h-12 grid-cols-[52px_minmax(0,1fr)] gap-2 border-t border-border py-1.5">
              <span className="text-meta font-semibold text-muted-foreground">{`${String(h).padStart(2, '0')}:00`}</span>
              <span className="flex min-w-0 flex-col gap-1.5">
                {dansHeure.map((r) => (
                  <BlocRdv key={r.id} r={r} genre={genreDe(r)} />
                ))}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** La vue « Semaine » : les sept jours, et les rendez-vous de chacun. */
export function VueSemaine({ jour, aujourdhui, rendezVous, onJour }: { jour: Date; aujourdhui: Date; rendezVous: ElementAgenda[]; onJour: (d: Date) => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const debut = startOfWeek(jour, { weekStartsOn: 1 })
  return (
    <ol className="flex flex-col">
      {Array.from({ length: 7 }, (_, i) => addDays(debut, i)).map((j) => {
        const rdv = rdvDuJour(rendezVous, j)
        const auj = isSameDay(j, aujourdhui)
        return (
          <li key={j.toISOString()} className="flex flex-col gap-1 border-t border-border py-2.5 sm:flex-row sm:gap-4">
            <button type="button" onClick={() => onJour(j)} className={cn('flex w-[120px] flex-none items-baseline gap-1.5 pt-3 text-left text-sm hover:text-primary sm:flex-col sm:gap-0', auj ? 'text-primary' : 'text-foreground')}>
              <b className="capitalize">{formaterDate(j, 'jourSemaine')}</b>
              <span className="text-meta text-muted-foreground">{auj ? t('aujourdhui') : formaterDate(j, 'jourMois')}</span>
            </button>
            {rdv.length === 0 ? (
              <span className="text-meta text-muted-foreground sm:pt-3">{t('libre')}</span>
            ) : (
              <ul className="min-w-0 flex-1">
                {rdv.map((r) => (
                  <LigneRdv key={r.id} r={r} />
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** La vue « Mois » : les jours du mois et leurs rendez-vous (deux au plus, puis « +N ») ; un jour ouvre la vue Jour. */
export function VueMois({ jour, aujourdhui, rendezVous, genreDe, onJour }: { jour: Date; aujourdhui: Date; rendezVous: ElementAgenda[]; genreDe: (r: ElementAgenda) => GenreRdv; onJour: (d: Date) => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const { t: tc } = useTranslation()
  const jours = eachDayOfInterval({ start: startOfWeek(startOfMonth(jour), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(jour), { weekStartsOn: 1 }) })
  return (
    <div className="grid grid-cols-7 gap-1">
      {JOURS.map((j) => (
        <span key={j} aria-hidden className="py-1 text-center text-xs font-semibold text-muted-foreground">
          {tc(`consultation.jours.${j}`)}
        </span>
      ))}
      {jours.map((d) => {
        const rdv = rdvDuJour(rendezVous, d)
        const dehors = !isSameMonth(d, jour)
        return (
          <button
            key={d.toISOString()}
            type="button"
            onClick={() => onJour(d)}
            aria-label={`${formaterDate(d, 'longue')} · ${t('nbJour', { count: rdv.length })}`}
            className={cn('flex min-h-14 min-w-0 flex-col gap-1 rounded-md border p-1 text-left hover:border-primary sm:min-h-24 sm:p-1.5', dehors ? 'border-transparent opacity-50' : 'border-border', isSameDay(d, aujourdhui) && 'border-primary')}
          >
            <span className={cn('text-xs font-bold', isSameDay(d, aujourdhui) ? 'text-primary' : 'text-foreground')}>{format(d, 'd')}</span>
            {/* Sur téléphone, une pastille par rendez-vous ; sur ordinateur, l'heure et le titre. */}
            <span className="flex flex-wrap gap-0.5 sm:hidden">
              {rdv.map((r) => (
                <span key={r.id} aria-hidden className={cn('size-1.5 rounded-full', TEINTES_RDV[genreDe(r)].point)} />
              ))}
            </span>
            <span className="hidden min-w-0 flex-col gap-0.5 sm:flex">
              {rdv.slice(0, 2).map((r) => (
                <span key={r.id} className={cn('truncate rounded-sm border-l-2 px-1 text-legende text-foreground', TEINTES_RDV[genreDe(r)].bloc)}>
                  {formaterDate(r.quand, 'heure')} {r.titre}
                </span>
              ))}
              {rdv.length > 2 && <span className="text-legende font-bold text-muted-foreground">{t('plus', { n: rdv.length - 2 })}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Le petit calendrier du mois (image du client) : ses jours ouverts, les jours qui ont des rendez-vous, le jour affiché ; la légende des couleurs. */
export function MiniCalendrier({ mois, jour, aujourdhui, rendezVous, dispo, genreDe, onMois, onJour }: { mois: Date; jour: Date; aujourdhui: Date; rendezVous: ElementAgenda[]; dispo?: DisponibiliteConsultant; genreDe: (r: ElementAgenda) => GenreRdv; onMois: (d: Date) => void; onJour: (d: Date) => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const { t: tc } = useTranslation()
  const jours = eachDayOfInterval({ start: startOfWeek(startOfMonth(mois), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(mois), { weekStartsOn: 1 }) })
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="flex items-center justify-between">
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t('moisPrecedent')} onClick={() => onMois(addDays(startOfMonth(mois), -1))}>
          <ChevronLeft />
        </Button>
        <b className="text-sm text-foreground first-letter:uppercase">{formaterDate(mois, 'moisAnnee')}</b>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t('moisSuivant')} onClick={() => onMois(addDays(endOfMonth(mois), 1))}>
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {JOURS.map((j) => (
          <span key={j} aria-hidden className="py-0.5 text-legende font-semibold text-muted-foreground">
            {tc(`consultation.jours.${j}`).slice(0, 2)}
          </span>
        ))}
        {jours.map((d) => {
          if (!isSameMonth(d, mois)) return <span key={d.toISOString()} aria-hidden />
          const rdv = rdvDuJour(rendezVous, d)
          const choisi = isSameDay(d, jour)
          const ouvert = d >= aujourdhui && jourOuvert(dispo, d)
          return (
            <button
              key={d.toISOString()}
              type="button"
              aria-pressed={choisi}
              aria-label={`${formaterDate(d, 'longue')} · ${t('nbJour', { count: rdv.length })}`}
              onClick={() => onJour(d)}
              className={cn('relative flex h-8 items-center justify-center rounded-md text-xs', choisi ? 'bg-primary font-bold text-primary-foreground' : ouvert ? 'bg-success-wash font-semibold text-foreground' : 'text-foreground hover:bg-muted', isSameDay(d, aujourdhui) && !choisi && 'ring-1 ring-primary')}
            >
              {format(d, 'd')}
              {rdv.length > 0 && <span aria-hidden className={cn('absolute bottom-0.5 size-1 rounded-full', choisi ? 'bg-primary-foreground' : TEINTES_RDV[genreDe(rdv[0]!)].point)} />}
            </button>
          )
        })}
      </div>
      <b className="border-t border-border pt-2.5 text-xs text-foreground">{t('legende')}</b>
      <ul className="-mt-2 flex flex-col gap-1 text-xs text-muted-foreground">
        {GENRES_RDV.map((g) => (
          <li key={g} className="flex items-center gap-2">
            <span aria-hidden className={cn('size-2.5 rounded-full', TEINTES_RDV[g].point)} />
            {t(`genres.${g}`)}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-sm bg-success-wash ring-1 ring-success-line" />
          {t('disponible')}
        </li>
      </ul>
    </div>
  )
}
