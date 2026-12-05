import { useMonEcole } from '@/modules/compte/auth/hooks/useSession'
import { useFormations } from '@/data/hooks'
import type { FormationPro } from '@/shared/types'
import { niveauxDuCours } from '@/shared/utils/coursLangue'

/**
 * Les formations de l'établissement connecté, telles que « Gérer les
 * formations » les montre : une ligne par formation (celles de sa page
 * publique, il n'y a pas de brouillon). `fiche(id)` : la formation d'une ligne.
 */
export function useFormationsEcole() {
  const { ecole, formations } = useMonEcole()
  const toutes = useFormations()
  const lignes: FormationPro[] = formations.map((f) => ({ id: f.id, nom: f.nom, code: f.code, filiere: f.filiere, diplome: f.diplome, duree: `${f.dureeMois} mois`, rentree: f.rentree, niveaux: niveauxDuCours(f) || undefined }))
  return {
    lignes,
    fiche: (id: string) => toutes.find((x) => x.id === id && x.etablissementId === ecole.id),
    toutes,
  }
}
