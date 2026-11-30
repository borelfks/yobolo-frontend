import { useFormations } from '@/data/hooks'
import { principalesFilieres } from '@/modules/ecole/etablissements/schoolListing'

/** Les principales filières d'un établissement, calculées à partir de ses formations publiées (page publique, tableau de bord, profil). */
export function usePrincipalesFilieres(etablissementId: string) {
  return principalesFilieres(useFormations().filter((f) => f.etablissementId === etablissementId))
}
