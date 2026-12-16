import { fcfa, nombreCourt, num, pct } from '@/shared/utils/format'
import { CarteSection, AideSection } from './Cartes'
import { AnneauRepartition, ColonnesRepartition } from './Repartitions'

export type LigneBarre = { nom: string; valeur: number; /** Remplace la valeur affichée (« Bientôt »). */ note?: string }

/**
 * Une carte « barres horizontales » du canevas (comptes par type, par région,
 * sources des visites…) : par ligne, le nom, la valeur et sa part du total,
 * puis une barre bleue proportionnelle à la plus grande valeur. `forme` : la
 * même carte en anneau (parts d'un tout) ou en colonnes (peu de catégories),
 * pour ne pas montrer partout le même graphique.
 */
export function BarresHorizontales({
  id,
  titre,
  aide,
  lignes,
  total,
  unite,
  forme = 'barres',
}: {
  id: string
  titre: string
  aide?: string
  lignes: LigneBarre[]
  /** Total pour la part en % (sinon pas de part). */
  total?: number
  /** Unité après la valeur (« vues »). */
  unite?: string
  forme?: 'barres' | 'anneau' | 'colonnes'
}) {
  const max = Math.max(1, ...lignes.map((l) => l.valeur))
  const reelles = lignes.filter((l) => !l.note)
  return (
    <CarteSection id={id} titre={titre} aside={aide ? <AideSection>{aide}</AideSection> : undefined}>
      {forme === 'anneau' ? (
        <AnneauRepartition nom={titre} lignes={reelles} unite={unite} texte={unite === 'FCFA' ? fcfa : undefined} centre={unite === 'FCFA' ? nombreCourt : undefined} />
      ) : forme === 'colonnes' ? (
        <ColonnesRepartition nom={titre} lignes={reelles} />
      ) : (
      <ul className="flex flex-col gap-3">
        {lignes.map((l) => (
          <li key={l.nom} className="flex flex-col gap-1">
            <span className="flex justify-between gap-2 text-sm">
              <span className="min-w-0 truncate">{l.nom}</span>
              <span className="flex-none">
                <b>{l.note ?? `${num(l.valeur)}${unite ? ` ${unite}` : ''}`}</b>
                {total ? <span className="text-muted-foreground"> · {pct(l.valeur / total)}</span> : null}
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
