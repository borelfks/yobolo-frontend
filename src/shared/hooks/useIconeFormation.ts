import { useCollection } from '@/data'
import type { TypeSlug } from '@/shared/types'
import { apparenceIcone, nomSimple, suggestionDiplome, suggestionFormation, type IconeFormation } from '@/shared/utils/iconesFormations'

/**
 * L'icône d'une filière (ou d'un domaine), pour le site : celle que l'équipe
 * YIBOLO a choisie dans la nomenclature des formations (Référentiels ›
 * Formations) pour un élément de ce nom, avec sa couleur ; sinon celle que le
 * nom suggère ; sinon celle des noms suivants (son domaine).
 */
export function useIconeFormation(): (...noms: (string | undefined)[]) => IconeFormation {
  const choisies = new Map(
    useCollection('nomenclatureFormations')
      .filter((e) => e.icone)
      .map((e) => [nomSimple(e.nom), e] as const),
  )
  return (...noms) => {
    for (const nom of noms) {
      const e = nom ? choisies.get(nomSimple(nom)) : undefined
      if (e?.icone) return apparenceIcone(e.icone, e.couleur)
    }
    const s = suggestionFormation(...noms)
    return apparenceIcone(s.icone, s.couleur)
  }
}

/**
 * L'icône d'un diplôme d'un type d'école, pour le site : celle que l'équipe
 * YIBOLO a choisie (Référentiels › Diplômes), avec sa couleur ; sinon celle
 * que le nom suggère (BTS, Licence, Master…).
 */
export function useIconeDiplome(type: TypeSlug): (nom: string) => IconeFormation {
  const diplomes = useCollection('diplomes')
  return (nom) => {
    const d = diplomes.find((x) => x.typeSlug === type && nomSimple(x.nom) === nomSimple(nom)) ?? diplomes.find((x) => nomSimple(x.nom) === nomSimple(nom))
    if (d?.icone) return apparenceIcone(d.icone, d.couleur)
    const s = suggestionDiplome(nom)
    return apparenceIcone(s.icone, d?.couleur ?? s.couleur)
  }
}
