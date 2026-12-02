import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonTable, SkeletonZone } from '@/shared/blocs/Squelettes'
import { EnteteReferentiels } from '@/modules/admin/referentiels/components/EnteteReferentiels'
import type { OngletListe } from '@/modules/admin/referentiels/referentiels'
import { TableauReferentiel } from '@/modules/admin/referentiels/listes/components/TableauReferentiel'

/** 10.1 à 10.5 Référentiels : Domaines d'activité, Sujets, Domaines de formation, Diplômes, Permis. */
export function ListesReferentiels({ onglet }: { onglet: OngletListe }) {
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
        <TableauReferentiel key={onglet} onglet={onglet} />
      </ChargementDonnees>
    </>
  )
}
