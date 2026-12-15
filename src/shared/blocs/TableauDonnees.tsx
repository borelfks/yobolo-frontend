import { useState, type ReactNode } from 'react'
import { createPaginatedRowModel, rowPaginationFeature, tableFeatures, useTable, type ColumnDef, type RowData } from '@tanstack/react-table'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useEstMobile } from '@/shared/hooks/useEstMobile'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'
import { CarteSection } from './Cartes'

/** TanStack Table (v9) : seule la pagination est activée ; la recherche filtre la liste avant le tableau. */
const fonctions = tableFeatures({ rowPaginationFeature, paginatedRowModel: createPaginatedRowModel() })

export type Colonne<T> = {
  id: string
  /** Texte de l'en-tête (et étiquette de la cellule sur téléphone). */
  entete: string
  /** Largeur dans la grille (« minmax(0, 2fr) », « 140px »…). */
  largeur: string
  cellule: (ligne: T) => ReactNode
}

type Props<T> = {
  /** Nom de la liste pour les lecteurs d'écran. */
  label: string
  donnees: T[]
  colonnes: Colonne<T>[]
  /** Recherche : texte d'aide et texte d'une ligne dans lequel chercher. */
  recherche?: { placeholder: string; texte: (ligne: T) => string }
  /** Tuiles de chiffres au-dessus (Grille + TuileChiffre). */
  tuiles?: ReactNode
  /** Encadré « Bon à savoir ». */
  conseil?: ReactNode
  /** Listes déroulantes de filtre, à côté de la recherche. */
  filtres?: ReactNode
  /** Bouton d'ajout, au bout de la barre de recherche. */
  ajout?: ReactNode
  /** Puces de filtre, sous la recherche. */
  puces?: ReactNode
  /** Boutons et menu « … » d'une ligne (à droite). */
  actions?: (ligne: T) => ReactNode
  /** Largeur de la colonne des actions. */
  largeurActions?: string
  /** Liste vide ou recherche sans résultat. */
  vide: { titre: string; texte?: string; action?: ReactNode }
  /** Mot après le total de la pagination (« comptes », « publications »). */
  unite: string
  parPage?: number
  getId: (ligne: T) => string
}

/**
 * La liste de données du canevas (utilisateurs, modération, signalements,
 * référentiels, journal) sur TanStack Table : tuiles, « Bon à savoir »,
 * recherche, filtres, bouton d'ajout, puces, en-têtes en capitales, lignes
 * séparées par un trait (empilées avec leurs étiquettes sur téléphone),
 * actions à droite, état vide et pagination « 1 – 10 sur N ».
 */
export function TableauDonnees<T extends RowData>({ label, donnees, colonnes, recherche, tuiles, conseil, filtres, ajout, puces, actions, largeurActions = 'auto', vide, unite, parPage = 10, getId }: Props<T>) {
  const { t } = useTranslation()
  const mobile = useEstMobile()
  const [texte, setTexte] = useState('')
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: parPage })
  const cherche = texte.trim().toLowerCase()
  const filtrees = recherche && cherche ? donnees.filter((d) => recherche.texte(d).toLowerCase().includes(cherche)) : donnees
  const definitions: ColumnDef<typeof fonctions, T>[] = colonnes.map((c) => ({ id: c.id, header: c.entete }))
  const table = useTable({
    features: fonctions,
    data: filtrees,
    columns: definitions,
    getRowId: getId,
    state: { pagination },
    onPaginationChange: setPagination,
  })
  const chercher = (valeur: string) => {
    setTexte(valeur)
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }
  const total = filtrees.length
  const lignes = table.getPaginatedRowModel().rows
  const grille = { gridTemplateColumns: [...colonnes.map((c) => c.largeur), ...(actions ? [largeurActions] : [])].join(' ') }
  const debut = total ? pagination.pageIndex * pagination.pageSize + 1 : 0
  const fin = Math.min((pagination.pageIndex + 1) * pagination.pageSize, total)
  const pages = table.getPageCount()

  return (
    <CarteSection label={label}>
      {tuiles}
      {conseil && <div className="flex flex-wrap gap-x-2.5 gap-y-1.5 rounded-md bg-primary-soft px-3.5 py-3 text-sm text-primary-strong">{conseil}</div>}
      {(recherche || filtres || ajout) && (
        <div className="flex flex-wrap items-center gap-2.5">
          {recherche && (
            <label className="flex h-11 min-w-0 flex-[1_1_240px] items-center gap-2 rounded-sm border border-input bg-card px-3.5 text-muted-foreground focus-within:border-ring focus-within:outline-2 focus-within:outline-ring">
              <Search className="size-[18px] flex-none" aria-hidden />
              <input
                type="search"
                value={texte}
                onChange={(e) => chercher(e.target.value)}
                aria-label={recherche.placeholder}
                placeholder={recherche.placeholder}
                className="min-w-0 flex-1 border-0 bg-transparent text-ui text-foreground outline-none placeholder:text-subtle-foreground"
              />
            </label>
          )}
          {filtres}
          {ajout}
        </div>
      )}
      {puces}
      <div role="table" aria-label={label} aria-rowcount={total}>
        {!mobile && (
          <div role="row" className="grid gap-3 pb-2.5 text-xs font-bold tracking-[0.02em] text-muted-foreground uppercase" style={grille}>
            {colonnes.map((c) => (
              <span role="columnheader" key={c.id}>
                {c.entete}
              </span>
            ))}
            {actions && <span role="columnheader" className="sr-only">{t('tableau.actions')}</span>}
          </div>
        )}
        {lignes.map((ligne) => (
          <div role="row" key={ligne.id} className={cn('border-t border-border', mobile ? 'flex flex-col gap-2 py-3.5' : 'grid items-center gap-3 py-3')} style={mobile ? undefined : grille}>
            {colonnes.map((colonne, i) => (
              <span role="cell" key={colonne.id} className={cn('flex min-w-0 items-center gap-2.5 text-sm', mobile && i > 0 && 'gap-3')}>
                {mobile && i > 0 && <span className="min-w-[120px] flex-none text-meta font-semibold text-muted-foreground">{colonne.entete}</span>}
                {colonne.cellule(ligne.original)}
              </span>
            ))}
            {actions && (
              <span role="cell" className="relative flex flex-wrap items-center justify-start gap-1.5 md:justify-end">
                {actions(ligne.original)}
              </span>
            )}
          </div>
        ))}
      </div>
      {/* L'état vide est hors du tableau : un tableau ne contient que des lignes. */}
      {total === 0 && (
        <div className="flex flex-col items-center gap-2 border-t border-border px-4 py-9 text-center">
          <b className="text-base">{vide.titre}</b>
          {vide.texte && <span className="text-sm text-muted-foreground">{vide.texte}</span>}
          {vide.action}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-3">
        <span className="text-sm text-muted-foreground">{total ? t('tableau.resultats', { debut: num(debut), fin: num(fin), total: num(total), unite }) : t('tableau.aucun')}</span>
        {pages > 1 && (
          <nav aria-label={t('pagination.label')} className="flex flex-wrap items-center gap-1">
            <button type="button" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label={t('pagination.previous')} className={bouton}>
              <ChevronLeft className="size-4" aria-hidden />
              {!mobile && <span>{t('tableau.precedent')}</span>}
            </button>
            {numeros(pagination.pageIndex + 1, pages, mobile).map((n, i) =>
              n === null ? (
                <span key={`p${i}`} aria-hidden className="grid h-8 min-w-6 place-items-center text-sm text-subtle-foreground">
                  …
                </span>
              ) : (
                <button
                  key={n}
                  type="button"
                  onClick={() => table.setPageIndex(n - 1)}
                  aria-label={t('tableau.page', { n })}
                  aria-current={n === pagination.pageIndex + 1 ? 'page' : undefined}
                  className={cn(bouton, 'aria-[current=page]:bg-foreground aria-[current=page]:text-white')}
                >
                  {n}
                </button>
              ),
            )}
            <button type="button" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label={t('pagination.next')} className={bouton}>
              {!mobile && <span>{t('tableau.suivant')}</span>}
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </nav>
        )}
      </div>
    </CarteSection>
  )
}

const bouton =
  'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center gap-1 rounded-xs px-2 text-sm font-semibold text-muted-foreground outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent'

/** Les numéros affichés : tous s'il y en a peu, sinon le premier, les voisins, le dernier (null = « … »). */
function numeros(page: number, pages: number, mobile: boolean): (number | null)[] {
  if (pages <= (mobile ? 5 : 7)) return Array.from({ length: pages }, (_, i) => i + 1)
  const voisins = mobile ? [1, page, pages] : [1, page - 1, page, page + 1, pages]
  const liste = [...new Set(voisins.filter((x) => x >= 1 && x <= pages))].sort((a, b) => a - b)
  return liste.flatMap((x, i) => (i && x - (liste[i - 1] ?? x) > 1 ? [null, x] : [x]))
}
