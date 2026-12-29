import { useTranslation } from 'react-i18next'
import { Bar, BarChart, Cell, LabelList, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/shared/shadcn/chart'
import { cn } from '@/shared/utils/cn'
import { num, pct } from '@/shared/utils/format'

/*
 * Les graphiques d'une répartition (statistiques du site et de l'admin, un
 * seul code ; demande du 2026-12-16 : « n'utilise pas seulement un type de
 * diagramme ») :
 * - l'anneau, pour les parts d'un tout (sources, types de comptes, revenus) ;
 * - les colonnes, pour peu de catégories qu'on compare (types de clients,
 *   statuts, diplômes, jours) ;
 * les barres horizontales (`BarresHorizontales`) restent pour les classements.
 * Couleurs : les jetons des graphiques, dans un ordre fixe.
 */

export type LigneRepartition = { nom: string; valeur: number }

/** Les couleurs d'une répartition, dans l'ordre (jamais recalculées selon le rang). */
const COULEURS = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)', 'var(--color-chart-4)', 'var(--color-chart-5)'] as const
/** Au-delà de 5 parts, les plus petites se regroupent dans « Autres ». */
const PARTS_MAX = 5

/** Les parts d'un anneau : les 4 plus grandes et « Autres » s'il y en a plus de 5. */
function parts(lignes: LigneRepartition[], autres: string) {
  const positives = lignes.filter((l) => l.valeur > 0)
  if (positives.length <= PARTS_MAX) return positives
  const triees = positives.toSorted((a, b) => b.valeur - a.valeur)
  return [...triees.slice(0, PARTS_MAX - 1), { nom: autres, valeur: triees.slice(PARTS_MAX - 1).reduce((n, l) => n + l.valeur, 0) }]
}

/**
 * Un anneau et sa légende (nom, valeur, part) : le total au centre. `unite` :
 * ce que compte le total (« visites », « comptes », « FCFA ») ; `texte` : la
 * valeur affichée d'une part (un montant, par exemple) ; `centre` : le total
 * écrit au centre (court, pour un montant). `colonne` : la légende toujours
 * sous l'anneau (une carte étroite).
 */
export function AnneauRepartition({ nom, lignes, unite, texte, centre, colonne = false }: { nom: string; lignes: LigneRepartition[]; unite?: string; texte?: (valeur: number) => string; centre?: (total: number) => string; colonne?: boolean }) {
  const { t } = useTranslation()
  const donnees = parts(lignes, t('graphique.autres'))
  const total = donnees.reduce((n, l) => n + l.valeur, 0)
  const valeur = texte ?? ((v: number) => num(v))
  if (total === 0) return <p className="py-2 text-sm text-muted-foreground">{t('graphique.vide')}</p>
  const config = Object.fromEntries(donnees.map((l, i) => [`p${i}`, { label: l.nom, color: COULEURS[i % COULEURS.length] }])) satisfies ChartConfig
  return (
    <div className={cn('flex flex-col items-center gap-4', !colonne && 'sm:flex-row sm:items-center')}>
      <div className="relative size-40 shrink-0">
        <ChartContainer config={config} className="aspect-square size-40" aria-label={t('graphique.resume', { nom, total: valeur(total) })}>
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent hideLabel formatter={(v, n) => `${n} : ${valeur(Number(v))}`} />} />
            <Pie data={donnees} dataKey="valeur" nameKey="nom" innerRadius={50} outerRadius={76} stroke="var(--color-card)" strokeWidth={2} isAnimationActive={false}>
              {donnees.map((l, i) => (
                <Cell key={l.nom} fill={COULEURS[i % COULEURS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <span aria-hidden className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <b className="text-lg leading-tight font-extrabold text-foreground">{centre ? centre(total) : texte ? valeur(total) : num(total)}</b>
          {unite && <span className="text-xs text-muted-foreground">{unite}</span>}
        </span>
      </div>
      <ul className="flex w-full min-w-0 flex-col gap-2">
        {donnees.map((l, i) => (
          <li key={l.nom} className="flex items-center gap-2 text-sm">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: COULEURS[i % COULEURS.length] }} />
            <span className="min-w-0 flex-1 truncate text-foreground">{l.nom}</span>
            <b className="shrink-0 text-foreground">{valeur(l.valeur)}</b>
            <span className="w-11 shrink-0 text-right text-muted-foreground">{pct(l.valeur / total)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Des colonnes, une par catégorie, la valeur au-dessus ; le nom dessous (coupé s'il est long, entier au survol). */
export function ColonnesRepartition({ nom, lignes, texte }: { nom: string; lignes: LigneRepartition[]; texte?: (valeur: number) => string }) {
  const { t } = useTranslation()
  const valeur = texte ?? ((v: number) => num(v))
  const total = lignes.reduce((n, l) => n + l.valeur, 0)
  if (lignes.length === 0) return <p className="py-2 text-sm text-muted-foreground">{t('graphique.vide')}</p>
  const config = { valeur: { label: nom, color: 'var(--color-chart-1)' } } satisfies ChartConfig
  const court = (v: string) => (v.length > 14 ? `${v.slice(0, 13)}…` : v)
  return (
    <ChartContainer config={config} className="aspect-auto h-48 w-full" aria-label={t('graphique.resume', { nom, total: valeur(total) })}>
      <BarChart data={lignes} margin={{ top: 22, right: 4, left: 4, bottom: 0 }} barCategoryGap="24%">
        <XAxis dataKey="nom" tickLine={false} axisLine={{ stroke: 'var(--color-input)' }} interval={0} tickFormatter={court} fontSize={12} />
        <YAxis hide allowDecimals={false} domain={[0, 'dataMax']} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(v) => valeur(Number(v))} />} />
        <Bar dataKey="valeur" fill="var(--color-valeur)" radius={[4, 4, 0, 0]} minPointSize={2} maxBarSize={56} isAnimationActive={false}>
          <LabelList dataKey="valeur" position="top" formatter={(v: unknown) => valeur(Number(v))} className="fill-foreground text-xs font-bold" />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
