import { data, newId, useCollection } from '@/data'
import { useJournal } from '@/modules/admin/referentiels/hooks/useJournal'
import { enSlug, journalFr, mettreAJour } from '@/modules/admin/referentiels/referentiels'
import type { CleCouleurIcone, CleIconeFormation, ElementNomenclature, NiveauNomenclature } from '@/shared/types'
import { estActif, rangDe } from '@/shared/utils/referentiels'

/** Les niveaux de la nomenclature, de haut en bas. */
const NIVEAUX: NiveauNomenclature[] = ['secteur', 'domaine', 'filiere', 'specialite', 'option']
/** Le niveau des enfants d'un niveau (aucun sous une option). */
export const niveauEnfant = (n?: NiveauNomenclature): NiveauNomenclature | undefined => (n ? NIVEAUX[NIVEAUX.indexOf(n) + 1] : 'secteur')

/** Un élément de la nomenclature vu par l'admin : ses enfants, ses ancêtres, s'il est actif, ses formations publiées (calculées). */
export type Noeud = ElementNomenclature & { enfants: string[]; chemin: string[]; actif: boolean; formations: number }

/**
 * La nomenclature des formations (table `nomenclatureFormations`) en arbre :
 * secteur › domaine › filière › spécialité › option. Le nombre de formations
 * d'un élément compte les formations publiées rangées sous lui (par leur
 * spécialité ou leur option).
 */
export function useNomenclatureAdmin() {
  const elements = useCollection('nomenclatureFormations')
  const formations = useCollection('formations')
  const parId = new Map(elements.map((e) => [e.id, e]))
  const ancetres = (id?: string): string[] => {
    const chemin: string[] = []
    let x = id ? parId.get(id) : undefined
    while (x?.parentId) {
      chemin.unshift(x.parentId)
      x = parId.get(x.parentId)
    }
    return chemin
  }
  // Pour chaque formation, l'élément le plus bas où elle est rangée et tous ses ancêtres.
  const compte = new Map<string, number>()
  for (const f of formations) {
    const bas = f.optionId ?? f.specialiteId
    if (!bas || !parId.has(bas)) continue
    for (const id of [...ancetres(bas), bas]) compte.set(id, (compte.get(id) ?? 0) + 1)
  }
  const ordonnes = elements
    .map((e, i) => ({ e, rang: rangDe(e, i, elements.length) }))
    .sort((a, b) => a.rang - b.rang)
    .map(({ e }) => e)
  const noeuds = new Map<string, Noeud>(
    ordonnes.map((e) => [e.id, { ...e, enfants: ordonnes.filter((x) => x.parentId === e.id).map((x) => x.id), chemin: ancetres(e.id), actif: estActif(e), formations: compte.get(e.id) ?? 0 }]),
  )
  const secteurs = ordonnes.filter((e) => e.niveau === 'secteur').map((e) => e.id)
  return {
    noeud: (id?: string) => (id ? noeuds.get(id) : undefined),
    secteurs,
    /** Le nombre d'éléments de chaque niveau. */
    nombre: (n: NiveauNomenclature) => elements.filter((e) => e.niveau === n).length,
    /** Les formations publiées rangées dans la nomenclature. */
    publiees: formations.filter((f) => f.optionId ?? f.specialiteId).length,
  }
}

/** Les niveaux qui ont une icône : elle s'affiche sur le site à côté de la filière (filtres, page « Filières ») et de son domaine. */
export const NIVEAUX_AVEC_ICONE: NiveauNomenclature[] = ['domaine', 'filiere']

/** Ajouter, renommer (et changer l'icône), activer ou désactiver un élément de la nomenclature ; chaque action va au journal de l'équipe. */
export function useActionsNomenclature() {
  const noter = useJournal()
  const fr = journalFr()
  const objet = (nom: string) => fr('journal.objet', { nom, liste: fr('onglets.formations') })
  return {
    async ajouter(niveau: NiveauNomenclature, nom: string, parentId?: string, apparence?: { icone: CleIconeFormation; couleur: CleCouleurIcone }) {
      await data.create('nomenclatureFormations', { id: newId(enSlug(nom) || niveau), niveau, nom, parentId, ...apparence })
      await noter('elementAjoute', objet(nom), 'green')
    },
    async renommer(n: Noeud, nom: string, apparence?: { icone: CleIconeFormation; couleur: CleCouleurIcone }) {
      await mettreAJour('nomenclatureFormations', n.id, { nom, ...apparence })
      if (nom !== n.nom) await noter('elementRenomme', fr('journal.objetRenomme', { ancien: n.nom, nom, liste: fr('onglets.formations') }), 'blue')
      if (apparence && (apparence.icone !== n.icone || apparence.couleur !== n.couleur)) await noter('iconeChangee', objet(nom), 'blue')
    },
    async basculer(n: Noeud) {
      await mettreAJour('nomenclatureFormations', n.id, { actif: !n.actif })
      await noter(n.actif ? 'elementDesactive' : 'elementActive', objet(n.nom), n.actif ? 'gray' : 'green')
    },
  }
}
