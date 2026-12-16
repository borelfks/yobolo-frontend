import { useTranslation } from 'react-i18next'
import { CarteSection } from '@/shared/blocs/Cartes'
import { AnneauRepartition, ColonnesRepartition } from '@/shared/blocs/Repartitions'
import { Button } from '@/shared/shadcn/button'
import { num, pct } from '@/shared/utils/format'

export type LigneGraphique = { nom: string; valeur: number }

/**
 * Une carte « graphique » des statistiques (planche Statistiques) : titre,
 * sous-titre, « Exporter (CSV) », puis une barre horizontale par ligne avec sa
 * valeur et sa part du total.
 * - `nombre` : « 1 234 vues · 38 % » (unité et part facultatives) ;
 * - `part` : la valeur est déjà une part (0,38 → « 38 % ») ;
 * - `note` : « 4,7 / 5 ».
 * `forme` : en anneau (parts d'un tout) ou en colonnes (peu de catégories)
 * plutôt qu'en barres, pour varier les graphiques d'un onglet.
 */
export function CarteGraphique({
  titre,
  sous,
  lignes,
  total,
  unite,
  mode = 'nombre',
  forme = 'barres',
}: {
  titre: string
  sous: string
  lignes: LigneGraphique[]
  /** Total pour la part en % (sinon pas de part). */
  total?: number
  /** Unité après la valeur (« vues »), selon le nombre. */
  unite?: (n: number) => string
  mode?: 'nombre' | 'part' | 'note'
  forme?: 'barres' | 'anneau' | 'colonnes'
}) {
  const { t } = useTranslation('admin-statistiques')
  const max = Math.max(...lignes.map((l) => l.valeur), mode === 'note' ? 5 : 0, 1e-9)
  const texte = (l: LigneGraphique) => {
    if (mode === 'part') return pct(l.valeur)
    if (mode === 'note') return t('graphiques.note', { note: num(l.valeur) })
    return unite ? `${num(l.valeur)} ${unite(l.valeur)}` : num(l.valeur)
  }
  const texteValeur = (v: number) => texte({ nom: '', valeur: v })

  // « Exporter (CSV) » : le tableau de la carte, en fichier CSV (séparateur « ; », lisible par un tableur).
  const exporter = () => {
    const echapper = (v: string) => `"${v.replace(/"/g, '""')}"`
    const contenu = [[t('graphiques.colonneNom'), t('graphiques.colonneValeur')], ...lignes.map((l) => [l.nom, texte(l)])].map((r) => r.map(echapper).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob([`﻿${contenu}`], { type: 'text/csv;charset=utf-8' }))
    const lien = document.createElement('a')
    lien.href = url
    lien.download = `${titre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()}.csv`
    lien.click()
    URL.revokeObjectURL(url)
  }

  return (
    <CarteSection label={titre}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-lg font-extrabold">{titre}</h2>
          <span className="text-xs font-medium text-muted-foreground">{sous}</span>
        </div>
        <Button variant="link" className="text-meta" onClick={exporter}>
          {t('graphiques.exporter')}
        </Button>
      </div>
      {lignes.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">{t('graphiques.vide')}</p>
      ) : forme === 'anneau' ? (
        <AnneauRepartition nom={titre} lignes={lignes} texte={mode === 'nombre' ? undefined : texteValeur} />
      ) : forme === 'colonnes' ? (
        <ColonnesRepartition nom={titre} lignes={lignes} texte={mode === 'nombre' ? undefined : texteValeur} />
      ) : (
        <ul className="flex flex-col gap-3">
          {lignes.map((l) => (
            <li key={l.nom} className="flex flex-col gap-1">
              <span className="flex justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">{l.nom}</span>
                <span className="flex-none">
                  <b>{texte(l)}</b>
                  {mode === 'nombre' && total ? <span className="text-muted-foreground"> · {pct(l.valeur / total)}</span> : null}
                </span>
              </span>
              <span className="block h-2.5 overflow-hidden rounded-full bg-secondary" aria-hidden>
                <span className="block h-full rounded-full bg-primary" style={{ width: `${l.valeur ? Math.max(2, (l.valeur / max) * 100) : 0}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </CarteSection>
  )
}
