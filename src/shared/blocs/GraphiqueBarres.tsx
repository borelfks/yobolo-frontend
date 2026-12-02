import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/shared/shadcn/chart'
import { num } from '@/shared/utils/format'
import type { Point } from '@/shared/utils/periodes'
import { formaterDate } from '@/shared/utils/dates'

const CONFIG = { valeur: { label: 'valeur', color: 'var(--color-chart-1)' } } satisfies ChartConfig

/**
 * Le graphique en barres du canevas (« Nouveaux comptes », vues, lectures) :
 * une barre par jour (par semaine au-delà de 30 jours), grille légère, bulle
 * au survol avec la valeur et la date. `nom` : ce que compte une barre, pour
 * les lecteurs d'écran.
 */
export function GraphiqueBarres({ points, nom, hauteur = 180 }: { points: Point[]; nom: string; hauteur?: number }) {
  const { t } = useTranslation()
  const date = (p: Point) => (p.semaine ? t('periode.semaineDu', { date: formaterDate(p.date, 'jourMois') }) : formaterDate(p.date, 'jourMois'))
  const donnees = points.map((p) => ({ ...p, libelle: date(p) }))
  return (
    <div role="img" aria-label={t('graphique.resume', { nom, total: num(points.reduce((s, p) => s + p.valeur, 0)) })}>
      <ChartContainer config={CONFIG} className="aspect-auto w-full" style={{ height: hauteur }}>
        <BarChart data={donnees} margin={{ top: 4, right: 0, left: 0, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="libelle"
            tickLine={false}
            axisLine={{ stroke: 'var(--color-input)' }}
            interval="preserveStartEnd"
            minTickGap={40}
            tickFormatter={(v: string) => v.replace(/^[^0-9]+/, '')}
            fontSize={12}
          />
          <YAxis orientation="right" tickLine={false} axisLine={false} width={28} fontSize={12} allowDecimals={false} />
          <ChartTooltip
            cursor={false}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as (Point & { libelle: string }) | undefined
              if (!active || !p) return null
              return (
                <span role="status" className="flex flex-col rounded-md border border-border bg-popover px-3 py-2 shadow-floating">
                  <b className="text-ui font-extrabold">{num(p.valeur)}</b>
                  <span className="text-xs text-muted-foreground">{p.libelle}</span>
                </span>
              )
            }}
          />
          <Bar dataKey="valeur" fill="var(--color-valeur)" radius={[3, 3, 0, 0]} activeBar={{ fill: 'var(--color-primary-hover)' }} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </div>
  )
}
