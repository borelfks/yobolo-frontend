import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { AideSection, CarteSection } from '@/shared/blocs/Cartes'
import { Button } from '@/shared/shadcn/button'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/shared/shadcn/chart'
import { num } from '@/shared/utils/format'
import type { Point } from '@/shared/utils/periodes'
import { formaterDate } from '@/shared/utils/dates'

const CONFIG = { valeur: { label: 'valeur', color: 'var(--color-chart-1)' } } satisfies ChartConfig

/**
 * La courbe d'un onglet des statistiques (planche Statistiques) : titre, unité
 * (« Visites par jour »), aire bleue avec bulle au survol, puis « Afficher le
 * tableau des données » (les valeurs, de la plus récente à la plus ancienne).
 * `quoi` : ce que compte la courbe, au pluriel selon le nombre (« visites »).
 */
export function CourbeStatistiques({ id, titre, unite, points, entete, quoi }: { id: string; titre: string; unite: string; points: Point[]; entete: string; quoi: (n: number) => string }) {
  const { t } = useTranslation('admin-statistiques')
  const { t: tc } = useTranslation()
  const [tableau, setTableau] = useState(false)
  const date = (p: Point) => (p.semaine ? tc('periode.semaineDu', { date: formaterDate(p.date, 'jourMois') }) : formaterDate(p.date, 'jourMois'))
  const donnees = points.map((p) => ({ ...p, libelle: date(p) }))
  const semaines = points.some((p) => p.semaine)
  const total = points.reduce((s, p) => s + p.valeur, 0)

  return (
    <CarteSection id={id} titre={titre} aside={<AideSection>{unite}</AideSection>}>
      <div role="img" aria-label={tc('graphique.resume', { nom: titre, total: num(total) })}>
        <ChartContainer config={CONFIG} className="aspect-auto h-[220px] w-full">
          <AreaChart data={donnees} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="libelle"
              tickLine={false}
              axisLine={{ stroke: 'var(--color-input)' }}
              interval="preserveStartEnd"
              minTickGap={48}
              tickFormatter={(v: string) => v.replace(/^[^0-9]+/, '')}
              fontSize={12}
            />
            <YAxis orientation="right" tickLine={false} axisLine={false} width={44} fontSize={12} allowDecimals={false} tickFormatter={(v: number) => num(v)} />
            <ChartTooltip
              cursor={{ stroke: 'var(--color-muted-foreground)', strokeWidth: 1 }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as (Point & { libelle: string }) | undefined
                if (!active || !p) return null
                return (
                  <span role="status" className="flex flex-col rounded-md border border-border bg-popover px-3 py-2 shadow-floating">
                    <b className="text-ui font-extrabold">
                      {num(p.valeur)} {quoi(p.valeur)}
                    </b>
                    <span className="text-xs text-muted-foreground">{p.libelle}</span>
                  </span>
                )
              }}
            />
            <Area
              dataKey="valeur"
              type="linear"
              stroke="var(--color-valeur)"
              strokeWidth={2}
              fill="var(--color-valeur)"
              fillOpacity={0.1}
              activeDot={{ r: 5, fill: 'var(--color-valeur)', stroke: 'var(--color-card)', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </div>
      <Button variant="link" className="self-start text-meta" aria-expanded={tableau} aria-controls={`${id}-tableau`} onClick={() => setTableau((v) => !v)}>
        {t(tableau ? 'courbe.masquerTableau' : 'courbe.afficherTableau')}
      </Button>
      {tableau && (
        <div id={`${id}-tableau`} className="max-h-[220px] overflow-y-auto rounded-md border border-border">
          <table className="w-full border-collapse text-meta">
            <caption className="sr-only">{titre}</caption>
            <thead>
              <tr className="bg-muted text-left">
                <th scope="col" className="px-3 py-2">
                  {t(semaines ? 'courbe.semaine' : 'courbe.jour')}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {entete}
                </th>
              </tr>
            </thead>
            <tbody>
              {[...donnees].reverse().map((p) => (
                <tr key={p.date} className="border-t border-secondary">
                  <td className="px-3 py-1.5">{p.libelle}</td>
                  <td className="px-3 py-1.5 text-right font-bold">{num(p.valeur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </CarteSection>
  )
}
