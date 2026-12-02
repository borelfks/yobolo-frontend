import { data, newId, useCollection } from '@/data'
import type { DiplomeType, Domaine, PermisCode, PermisInfo, TypeSlug } from '@/shared/types'
import { useJournal } from '@/modules/admin/referentiels/hooks/useJournal'
import { COLLECTION_LISTE, enSlug, journalFr, mettreAJour, sansAccent, type OngletListe, type Supplement } from '@/modules/admin/referentiels/referentiels'
import { estActif, rangDe } from '@/shared/utils/referentiels'
import { useAutoEcoles } from '@/data/hooks'

export type Usage = { experts: number; entreprises: number; publications: number; formations: number; autoEcoles: number }

/**
 * Un élément d'une liste. Les domaines de formation et les diplômes existent
 * une fois par type d'établissement (« Certificat » pour les IPES, les CFP et
 * les Autres) : la liste les montre une seule fois, sous leur nom, comme le
 * canevas ; `ids` garde toutes leurs lignes.
 */
export type ElementReferentiel = {
  cle: string
  nom: string
  code?: PermisCode
  ids: string[]
  actif: boolean
  usage: Usage
  total: number
  rang: number
}

const VIDE: Usage = { experts: 0, entreprises: 0, publications: 0, formations: 0, autoEcoles: 0 }
export const CODES_PERMIS: PermisCode[] = ['A', 'B', 'C', 'D', 'E']

/** Regroupe les lignes (par nom pour les domaines de formation et les diplômes), dans l'ordre choisi. */
function construire<T extends { id: string; nom: string }>(lignes: T[], parNom: boolean, usage: (x: T) => Usage, code?: (x: T) => PermisCode) {
  const groupes = new Map<string, ElementReferentiel>()
  lignes.forEach((x, i) => {
    const cle = parNom ? sansAccent(x.nom) : x.id
    const rang = rangDe(x, i, lignes.length)
    const g = groupes.get(cle)
    if (g) {
      g.ids.push(x.id)
      g.actif ||= estActif(x)
      g.rang = Math.min(g.rang, rang)
      return
    }
    const u = usage(x)
    groupes.set(cle, { cle, nom: x.nom, code: code?.(x), ids: [x.id], actif: estActif(x), usage: u, total: u.experts + u.entreprises + u.publications + u.formations + u.autoEcoles, rang })
  })
  return [...groupes.values()].sort((a, b) => a.rang - b.rang)
}

/** Les éléments d'une liste et le nombre de comptes, publications ou formations qui les utilisent (calculés). */
export function useReferentiel(onglet: OngletListe): ElementReferentiel[] {
  const expertise = useCollection('domainesExpertise')
  const sujets = useCollection('sujetsPublication')
  const domaines = useCollection('domaines')
  const diplomes = useCollection('diplomes')
  const permis = useCollection('permis')
  const experts = useCollection('experts')
  const entreprises = useCollection('entreprises')
  const publications = useCollection('publications')
  const formations = useCollection('formations')
  const autoEcoles = useAutoEcoles()

  switch (onglet) {
    case 'expertise':
      return construire(expertise, false, (d) => ({
        ...VIDE,
        experts: experts.filter((e) => e.domaineId === d.id).length,
        entreprises: entreprises.filter((e) => e.domaine === d.id).length,
        publications: publications.filter((p) => p.domaines.includes(d.id)).length,
      }))
    case 'sujets':
      return construire(sujets, false, (s) => ({ ...VIDE, publications: publications.filter((p) => p.sujets.includes(s.id)).length }))
    case 'domaines':
      return construire(domaines, true, (d) => ({ ...VIDE, formations: formations.filter((f) => f.domaine === d.nom).length }))
    case 'diplomes':
      return construire(diplomes, true, (d) => ({ ...VIDE, formations: formations.filter((f) => f.diplome === d.nom).length }))
    case 'permis':
      return construire(
        permis,
        false,
        (p) => ({ ...VIDE, autoEcoles: autoEcoles.filter((a) => a.permis.includes(p.code)).length }),
        (p) => p.code,
      )
  }
}

/** Un identifiant lisible libre : « fiscalite », sinon « fiscalite-<horodatage> ». */
function idLibre(base: string, pris: Set<string>, prefixe: string) {
  return base && !pris.has(base) ? base : newId(base || prefixe)
}

/** Ajouter, renommer, activer ou désactiver, supprimer, monter ou descendre un élément ; chaque action va au journal. */
export function useActionsReferentiel(onglet: OngletListe) {
  const noter = useJournal()
  const collection = COLLECTION_LISTE[onglet]
  const fr = journalFr()
  const liste = fr(`onglets.${onglet}`)
  const objet = (nom: string) => fr('journal.objet', { nom, liste })

  return {
    async ajouter({ nom, types, code, rang }: { nom: string; types: TypeSlug[]; code?: PermisCode; rang: number }) {
      const ordre = rang
      switch (onglet) {
        case 'expertise': {
          const pris = new Set((await data.list('domainesExpertise')).map((x) => x.id))
          const el: { id: string; nom: string } & Supplement = { id: idLibre(enSlug(nom), pris, 'domaine'), nom, ordre }
          await data.create('domainesExpertise', el)
          break
        }
        case 'sujets': {
          const pris = new Set((await data.list('sujetsPublication')).map((x) => x.id))
          const el: { id: string; nom: string } & Supplement = { id: idLibre(enSlug(nom), pris, 'sujet'), nom, ordre }
          await data.create('sujetsPublication', el)
          break
        }
        case 'domaines': {
          const pris = new Set((await data.list('domaines')).map((x) => x.id))
          // Les compteurs d'un domaine (count, ecoles, formations) sont calculés par les écrans : on ne les écrit pas.
          for (const typeSlug of types) await data.create('domaines', { id: idLibre(`${typeSlug}-${enSlug(nom)}`, pris, typeSlug), typeSlug, nom, ordre } as Domaine & Supplement)
          break
        }
        case 'diplomes': {
          const pris = new Set((await data.list('diplomes')).map((x) => x.id))
          for (const typeSlug of types) await data.create('diplomes', { id: idLibre(`${typeSlug}-${enSlug(nom)}`, pris, typeSlug), typeSlug, nom, ordre } as DiplomeType & Supplement)
          break
        }
        case 'permis':
          // Le reste de la fiche du permis (prix, photos…) se complète dans l'univers Auto-écoles.
          if (code) await data.create('permis', { id: code, code, nom, ordre } as PermisInfo & Supplement)
          break
      }
      await noter('elementAjoute', objet(nom), 'green')
    },

    async renommer(el: ElementReferentiel, nom: string) {
      for (const id of el.ids) await mettreAJour(collection, id, { nom })
      // Les formations gardent le nom de leur domaine et de leur diplôme : elles suivent le nouveau nom.
      if (onglet === 'domaines' || onglet === 'diplomes') {
        const champ = onglet === 'domaines' ? 'domaine' : 'diplome'
        for (const f of await data.list('formations')) if (f[champ] === el.nom) await data.update('formations', f.id, { [champ]: nom })
      }
      await noter('elementRenomme', fr('journal.objetRenomme', { ancien: el.nom, nom, liste }), 'blue')
    },

    async basculer(el: ElementReferentiel) {
      for (const id of el.ids) await mettreAJour(collection, id, { actif: !el.actif })
      await noter(el.actif ? 'elementDesactive' : 'elementActive', objet(el.nom), el.actif ? 'gray' : 'green')
    },

    async supprimer(el: ElementReferentiel) {
      for (const id of el.ids) await data.remove(collection, id)
      await noter('elementSupprime', objet(el.nom), 'red')
    },

    /** Échange l'élément avec son voisin ; toute la liste reçoit alors son rang (`ordre`). */
    async deplacer(elements: ElementReferentiel[], index: number, sens: -1 | 1) {
      const cible = index + sens
      if (cible < 0 || cible >= elements.length) return
      const ordre = [...elements]
      const a = ordre[index]
      const b = ordre[cible]
      if (!a || !b) return
      ordre[index] = b
      ordre[cible] = a
      for (const [rang, el] of ordre.entries()) if (el.rang !== rang) for (const id of el.ids) await mettreAJour(collection, id, { ordre: rang })
      await noter('elementDeplace', objet(a.nom), 'gray')
    },
  }
}
