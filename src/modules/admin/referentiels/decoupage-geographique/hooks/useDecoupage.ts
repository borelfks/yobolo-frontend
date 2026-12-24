import { data, dateDeCreation, newId, useCollection } from '@/data'
import { useJournal } from '@/modules/admin/referentiels/hooks/useJournal'
import { enSlug, journalFr, mettreAJour } from '@/modules/admin/referentiels/referentiels'
import { estActif } from '@/shared/utils/referentiels'
import { useDecoupage } from '@/data/hooks'

export type Niveau = 'pays' | 'reg' | 'dep' | 'arr'
export type NiveauLieu = Exclude<Niveau, 'pays'>

/** Un établissement ou une auto-école, à l'endroit où il est placé. */
export type Place = { nom: string; ville: string; quartier: string }

/**
 * Un lieu du découpage. `cle` : « pays », « reg:centre », « dep:mfoundi »,
 * « arr:mfoundi/yaounde-i » (c'est aussi le paramètre `lieu` de l'adresse).
 */
export type Lieu = {
  cle: string
  niveau: Niveau
  id: string
  nom: string
  /** Chef-lieu (région, département). */
  chef: string
  /** Les clés des lieux au-dessus, du pays au parent. */
  parents: string[]
  enfants: string[]
  /** Ajouté par l'équipe (identifiant horodaté). */
  nouveau: boolean
  /** Faux s'il a été désactivé lui-même (`actif: false`). */
  actifPropre: boolean
  places: Place[]
}

/** Actif, ou désactivé (lui-même, ou avec le lieu au-dessus `herite`). */
export type StatutLieu = { actif: boolean; herite?: string }

export const CLE_PAYS = 'pays'
export const ENFANT: Record<Niveau, NiveauLieu | null> = { pays: 'reg', reg: 'dep', dep: 'arr', arr: null }
const COLLECTION = { reg: 'regions', dep: 'departements', arr: 'arrondissements' } as const

/** Le paramètre d'adresse d'un lieu (le pays n'en a pas). */
export const rechercheLieu = (cle: string) => ({ lieu: cle === CLE_PAYS ? undefined : cle })

/**
 * Le découpage du Cameroun lu dans les tables `regions`, `departements`,
 * `arrondissements`, avec les établissements et auto-écoles placés dans chaque
 * lieu (région par son nom, département et arrondissement par leur identifiant).
 */
export function useArbreDecoupage(nomPays: string) {
  const { regions, departements, arrondissements } = useDecoupage()
  // Tous les établissements du site, auto-écoles comprises (une seule table).
  const etablissements = useCollection('etablissements')

  const places = etablissements.map((e) => ({
    place: { nom: e.nom, ville: e.ville, quartier: e.quartier },
    region: e.region,
    departement: e.departement,
    arrondissement: 'arrondissement' in e && typeof e.arrondissement === 'string' ? e.arrondissement : undefined,
  }))

  const lieux = new Map<string, Lieu>()
  const regionParNom = new Map(regions.map((r) => [r.nom, r]))
  lieux.set(CLE_PAYS, {
    cle: CLE_PAYS,
    niveau: 'pays',
    id: CLE_PAYS,
    nom: nomPays,
    chef: '',
    parents: [],
    enfants: regions.map((r) => `reg:${r.id}`),
    nouveau: false,
    actifPropre: true,
    places: places.map((p) => p.place),
  })
  for (const r of regions) {
    lieux.set(`reg:${r.id}`, {
      cle: `reg:${r.id}`,
      niveau: 'reg',
      id: r.id,
      nom: r.nom,
      chef: r.chef,
      parents: [CLE_PAYS],
      enfants: departements.filter((d) => d.region === r.nom).map((d) => `dep:${d.id}`),
      nouveau: dateDeCreation(r.id) !== null,
      actifPropre: estActif(r),
      places: places.filter((p) => p.region === r.nom).map((p) => p.place),
    })
  }
  for (const d of departements) {
    const r = regionParNom.get(d.region)
    lieux.set(`dep:${d.id}`, {
      cle: `dep:${d.id}`,
      niveau: 'dep',
      id: d.id,
      nom: d.nom,
      chef: d.chefLieu,
      parents: r ? [CLE_PAYS, `reg:${r.id}`] : [CLE_PAYS],
      enfants: arrondissements.filter((a) => a.departement === d.id).map((a) => `arr:${a.id}`),
      nouveau: dateDeCreation(d.id) !== null,
      actifPropre: estActif(d),
      places: places.filter((p) => p.departement === d.id).map((p) => p.place),
    })
  }
  for (const a of arrondissements) {
    const dep = lieux.get(`dep:${a.departement}`)
    lieux.set(`arr:${a.id}`, {
      cle: `arr:${a.id}`,
      niveau: 'arr',
      id: a.id,
      nom: a.nom,
      chef: '',
      parents: dep ? [...dep.parents, dep.cle] : [CLE_PAYS],
      enfants: [],
      nouveau: dateDeCreation(a.id) !== null,
      actifPropre: estActif(a),
      places: places.filter((p) => p.arrondissement === a.id).map((p) => p.place),
    })
  }

  const pays = lieux.get(CLE_PAYS) as Lieu
  const lieu = (cle: string | undefined) => (cle && lieux.get(cle)) || pays
  const statut = (l: Lieu): StatutLieu => {
    if (!l.actifPropre) return { actif: false }
    const p = l.parents.map((c) => lieux.get(c)).find((x) => x && !x.actifPropre)
    return p ? { actif: false, herite: p.nom } : { actif: true }
  }
  /** Régions, départements et arrondissements, pour la recherche. */
  const tous = [...lieux.values()].filter((l) => l.niveau !== 'pays')
  return { lieu, statut, tous, pays }
}

/** Ajouter, renommer, désactiver, réactiver un lieu ; chaque action va au journal. */
export function useActionsLieu() {
  const noter = useJournal()
  const fr = journalFr()
  const objet = (niveau: Niveau, nom: string) => fr('journal.objet', { nom, liste: fr(`geo.niveaux.${niveau}`) })

  return {
    /** Ajoute un lieu sous `parent` (le pays, une région ou un département) ; rend sa clé. */
    async ajouter(niveau: NiveauLieu, parent: Lieu, nom: string, chef: string) {
      let cle: string
      if (niveau === 'reg') {
        // Une région du découpage est du pays de l'admin (« Cameroun », écrit en français dans les données).
        const r = await data.create('regions', { id: newId(enSlug(nom) || 'region'), nom, chef, image: '', pays: fr('geo.pays') })
        cle = `reg:${r.id}`
      } else if (niveau === 'dep') {
        const d = await data.create('departements', { id: newId(enSlug(nom) || 'departement'), region: parent.nom, nom, chefLieu: chef })
        cle = `dep:${d.id}`
      } else {
        // Même forme que les identifiants officiels : « département/nom ».
        const a = await data.create('arrondissements', { id: newId(`${parent.id}/${enSlug(nom) || 'arrondissement'}`), departement: parent.id, nom, ville: nom })
        cle = `arr:${a.id}`
      }
      await noter('lieuAjoute', objet(niveau, nom), 'green')
      return cle
    },

    async renommer(lieu: Lieu, nom: string) {
      if (lieu.niveau === 'pays') return
      await mettreAJour(COLLECTION[lieu.niveau], lieu.id, { nom })
      // Une région est désignée par son nom dans les départements, les villes et les adresses : ils suivent.
      if (lieu.niveau === 'reg') {
        for (const d of await data.list('departements')) if (d.region === lieu.nom) await data.update('departements', d.id, { region: nom })
        for (const v of await data.list('villes')) if (v.region === lieu.nom) await data.update('villes', v.id, { region: nom })
        for (const e of await data.list('etablissements')) if (e.region === lieu.nom) await data.update('etablissements', e.id, { region: nom })
      }
      await noter('lieuRenomme', fr('journal.objetRenomme', { ancien: lieu.nom, nom, liste: fr(`geo.niveaux.${lieu.niveau}`) }), 'blue')
    },

    async activer(lieu: Lieu, actif: boolean) {
      if (lieu.niveau === 'pays') return
      await mettreAJour(COLLECTION[lieu.niveau], lieu.id, { actif })
      await noter(actif ? 'lieuReactive' : 'lieuDesactive', objet(lieu.niveau, lieu.nom), actif ? 'green' : 'gray')
    },
  }
}
