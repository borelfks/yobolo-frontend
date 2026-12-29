import { useState } from 'react'
import { useOrganisation } from '@/modules/compte/auth/hooks/useSession'
import { data } from '@/data'
import { useParametres } from '@/data/hooks'
import { oui, prefixer, sousCles, texte, type Valeurs } from '@/shared/utils/reglages'

/**
 * Les réglages d'une rubrique des paramètres de l'organisation (école, entreprise, consultant ; une personne : `id`, son compte) (`compte`, `securite`,
 * `notifications`, `preferences`) : valeurs saisies, relues depuis la base,
 * et enregistrement (tout de suite avec `immediat`). `changer(cle, v, defaut)` :
 * revenir à la valeur enregistrée (ou au défaut) annule le changement ; `modifie`
 * dit s'il reste quelque chose à enregistrer.
 */
export function useReglages(rubrique: string, id?: string) {
  const organisation = useOrganisation()
  const cible = id ?? organisation.id
  const reglages = useParametres(cible)
  const enregistres = sousCles(rubrique, reglages)
  const [saisie, setSaisie] = useState<Valeurs>({})
  const valeurs = { ...enregistres, ...saisie }
  return {
    texte: (cle: string, defaut: string) => texte(valeurs, cle, defaut),
    oui: (cle: string, defaut: boolean) => oui(valeurs, cle, defaut),
    modifie: Object.keys(saisie).length > 0,
    changer: (cle: string, v: string | boolean, defaut?: string | boolean) =>
      setSaisie((s) => {
        const reste = Object.fromEntries(Object.entries(s).filter(([k]) => k !== cle))
        return v === (cle in enregistres ? enregistres[cle] : defaut) ? reste : { ...reste, [cle]: v }
      }),
    annuler: () => setSaisie({}),
    enregistrer: async (immediat: Valeurs = {}) => {
      await data.put('parametres', { id: cible, valeurs: { ...reglages, ...prefixer(rubrique, { ...valeurs, ...immediat }) } })
      setSaisie({})
    },
  }
}
