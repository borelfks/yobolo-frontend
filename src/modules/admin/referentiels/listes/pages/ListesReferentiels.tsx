import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonTable, SkeletonZone } from '@/shared/blocs/Squelettes'
import { EnteteReferentiels } from '@/modules/admin/referentiels/components/EnteteReferentiels'
import type { OngletListe } from '@/modules/admin/referentiels/referentiels'
import { TableauReferentiel } from '@/modules/admin/referentiels/listes/components/TableauReferentiel'

/**
 * Référentiels : une ou plusieurs listes simples sous l'en-tête (Domaines
 * d'activité, Sujets, Diplômes, Permis ; Galerie : les titres des albums des
 * établissements, puis ceux des auto-écoles).
 */
export function ListesReferentiels({ listes }: { listes: OngletListe[] }) {
  return (
    <>
      <EnteteReferentiels />
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonTable rows={8} columns={3} />
          </SkeletonZone>
        }
      >
        {listes.map((l) => (
          <TableauReferentiel key={l} onglet={l} titreVisible={listes.length > 1} />
        ))}
      </ChargementDonnees>
    </>
  )
}
