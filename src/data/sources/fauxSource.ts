import { addDays, setHours, setMinutes, startOfDay, subDays } from 'date-fns'
import { dateDesDonnees, jourISO } from '@/shared/utils/dates'
import { COLLECTIONS, type CollectionName, type Collections } from '../collections'
import type { DataSource } from '../source'
import { effacerValeur, ecrireValeur, lireValeur } from './indexedDb'

/**
 * FAUSSES DONNÉES, en attendant l'API de yibolo-backend (décision du 2026-11-27).
 *
 * Les données de départ sont les fichiers JSON de `src/data/fausses-donnees/`
 * (un fichier par table, une liste d'éléments dans l'ordre d'affichage).
 * Ce que le testeur ajoute ou modifie est gardé dans l'IndexedDB de son
 * navigateur : il le retrouve après un rechargement. Si le navigateur refuse
 * (navigation privée stricte), tout marche en mémoire le temps de la visite.
 *
 * Le jour où l'API existe, on écrit une source qui l'appelle (ou on passe
 * aux hooks générés par Orval) : les écrans ne changent pas.
 */

/**
 * À augmenter quand les fausses données ou leur forme changent : les copies
 * des testeurs reprennent alors les nouvelles données de départ, **en gardant
 * ce qu'ils ont ajouté** (comptes, espaces, candidatures, favoris…, décision
 * du 2026-12-24). Une donnée de départ qu'ils avaient modifiée ou supprimée
 * revient telle qu'elle est dans les fichiers.
 */
export const VERSION_DONNEES = '158'
const CLE = 'fausses-donnees'
const ANCIENNE_CLE_SQLITE = 'base-sqlite'

type Tables = { [K in CollectionName]?: Collections[K][] }
/** Les identifiants des données de départ, par table. */
type Depart = Partial<Record<CollectionName, string[]>>
/** La copie d'un testeur : ses tables et les identifiants des données de départ qu'elle a reçues (le reste, il l'a ajouté). */
type Copie = { version: string; tables: Tables; depart?: Depart }

/** Les identifiants des lignes de chaque table. */
const idsDe = (t: Tables): Depart => Object.fromEntries(Object.entries(t).map(([c, lignes]) => [c, (lignes as { id: string }[]).map((l) => l.id)]))

/**
 * Les nouvelles données de départ, avec ce que le testeur avait ajouté à
 * l'ancienne copie (ses lignes absentes des anciennes données de départ),
 * placé avant, comme tout ajout. Si une forme de champ change (un domaine
 * devient plusieurs), adapter aussi ces lignes ici.
 */
/**
 * Une ligne gardée, mise à la forme actuelle de sa table. Une offre d'avant
 * le 2026-12-24 a un niveau, une expérience, des langues… : son profil
 * recherché devient la liste de points (`profil`), vide à remplir ; plus de
 * matériel à apporter.
 */
function adapter(c: CollectionName, ligne: { id: string }): { id: string } {
  if (c === 'offres') {
    // Plus de niveau, d'expérience, de langues… (profil en points, 2026-12-24), ni de matériel à apporter, ni de « À la fin de l’apprentissage ».
    const { niveau: _n, experience: _e, langues: _l, diplomesSouhaites: _d, permis: _p, ageMin: _a, materiel: _m, certification: _c, profil, ...reste } = ligne as Record<string, unknown>
    return { ...reste, id: ligne.id, profil: Array.isArray(profil) ? profil : [] } as { id: string }
  }
  // Un profil professionnel gardé : plus de niveau d'expérience (retiré le 2026-12-30).
  if (c === 'profilsPro') {
    const { experience: _x, ...reste } = ligne as Record<string, unknown>
    return { ...reste, id: ligne.id } as { id: string }
  }
  return ligne
}

/**
 * Un compte, un type (2026-12-26) : un espace créé par un testeur depuis
 * « Créer un espace » (`proprietaireId`, sans mot de passe) devient un compte
 * qui se connecte seul, avec le mot de passe de la personne qui l'avait créé ;
 * la personne ne le garde plus comme espace actif.
 */
function comptesSepares(comptes: Collections['comptes'][]): Collections['comptes'][] {
  const possedes = new Set<string>()
  const separes = comptes.map((c) => {
    const { proprietaireId, ...reste } = c as Collections['comptes'] & { proprietaireId?: string }
    if (!proprietaireId) return c
    possedes.add(c.id)
    const proprietaire = comptes.find((p) => p.id === proprietaireId)
    return { ...reste, motDePasse: reste.motDePasse ?? proprietaire?.motDePasse, telephoneVerifie: true }
  })
  return separes.map((c) => (c.espaceActif && possedes.has(c.espaceActif) ? { ...c, espaceActif: '' } : c))
}

function avecLesAjouts(nouvelles: Tables, ancienne: Copie, departAncien: Depart): Tables {
  const fusion: Record<string, unknown[]> = { ...(nouvelles as Record<string, unknown[]>) }
  for (const c of COLLECTIONS) {
    const deDepart = new Set(departAncien[c] ?? [])
    const dejaLa = new Set(((nouvelles[c] ?? []) as { id: string }[]).map((l) => l.id))
    const ajouts = ((ancienne.tables[c] ?? []) as { id: string }[]).filter((l) => !deDepart.has(l.id) && !dejaLa.has(l.id)).map((l) => adapter(c, l))
    if (ajouts.length) fusion[c] = [...ajouts, ...(nouvelles[c] ?? [])]
  }
  if (fusion.comptes) fusion.comptes = comptesSepares(fusion.comptes as Collections['comptes'][])
  return fusion as Tables
}

/** Les fichiers JSON, chargés à la demande (ils ne pèsent pas sur la première page). */
const FICHIERS = import.meta.glob<unknown[]>('../fausses-donnees/*.json', { import: 'default' })

/*
 * Dates relatives des fausses données, pour que la démonstration reste juste
 * quel que soit le jour : elles deviennent de vraies dates au moment où le
 * navigateur copie les données.
 * - `le`, `decideeLe`, `traitement.le` (horodatages) : « J-3 10:15 » = il y a 3 jours à 10 h 15 (ISO) ; une heure d'aujourd'hui pas encore passée devient « maintenant ».
 * - `dateLimite`, `dateDebut` (début d'un apprentissage) : « J+6 » = dans 6 jours (« 2026-12-07 »).
 * - `rentree`, `debut` (session d'auto-école) : « J+40 » = dans 40 jours, au format des données (« 10 janv. 2027 »).
 * - `reponse.le` (réponse à un avis), `fermes` (jours fermés d'un consultant, « J+10 » = « 2026-12-20 »).
 * - `quand` (un rendez-vous), `creneaux` (créneau souhaité) : « J+2 10:00 » = dans 2 jours à 10 h (ISO).
 * - `periode` d'une demande de mission (« J+20 » au « J+45 »).
 */
const HORODATAGE_RELATIF = /^J-(\d+) (\d{2}):(\d{2})$/
const JOUR_RELATIF = /^J([+-]\d+)$/
const MOMENT_RELATIF = /^J([+-]\d+) (\d{2}):(\d{2})$/

function horodatage(valeur: unknown, maintenant: Date): unknown {
  const m = typeof valeur === 'string' ? HORODATAGE_RELATIF.exec(valeur) : null
  if (!m) return valeur
  const d = setMinutes(setHours(subDays(startOfDay(maintenant), Number(m[1])), Number(m[2])), Number(m[3]))
  return (d > maintenant ? maintenant : d).toISOString()
}

/** « J+2 10:00 » : dans 2 jours à 10 h (un rendez-vous, un créneau), en ISO ; avant ou après aujourd'hui. */
function moment(valeur: unknown, maintenant: Date): unknown {
  const m = typeof valeur === 'string' ? MOMENT_RELATIF.exec(valeur) : null
  if (!m) return valeur
  return setMinutes(setHours(addDays(startOfDay(maintenant), Number(m[1])), Number(m[2])), Number(m[3])).toISOString()
}

function jour(valeur: unknown, maintenant: Date, enTexte: boolean): unknown {
  const m = typeof valeur === 'string' ? JOUR_RELATIF.exec(valeur) : null
  if (!m) return valeur
  const d = addDays(startOfDay(maintenant), Number(m[1]))
  return enTexte ? dateDesDonnees(d) : jourISO(d)
}

function datesDeLaCopie(ligne: unknown, maintenant: Date): unknown {
  if (!ligne || typeof ligne !== 'object') return ligne
  const l = { ...(ligne as Record<string, unknown>) }
  if ('le' in l) l.le = horodatage(l.le, maintenant)
  // La validation d'une entreprise par l'équipe YIBOLO (entreprises de départ).
  if ('decideeLe' in l) l.decideeLe = horodatage(l.decideeLe, maintenant)
  // La décision de l'équipe sur un signalement de départ (« J-17 09:00 »).
  if (l.traitement && typeof l.traitement === 'object') l.traitement = { ...(l.traitement as Record<string, unknown>), le: horodatage((l.traitement as Record<string, unknown>).le, maintenant) }
  if ('dateLimite' in l) l.dateLimite = jour(l.dateLimite, maintenant, false)
  if ('dateDebut' in l) l.dateDebut = jour(l.dateDebut, maintenant, false)
  if ('rentree' in l) l.rentree = jour(l.rentree, maintenant, true)
  if ('debut' in l) l.debut = jour(l.debut, maintenant, true)
  // La réponse d'un consultant à un avis, et les jours fermés de ses disponibilités (« J+10 »).
  if (l.reponse && typeof l.reponse === 'object') l.reponse = { ...(l.reponse as Record<string, unknown>), le: horodatage((l.reponse as Record<string, unknown>).le, maintenant) }
  if (Array.isArray(l.fermes)) l.fermes = (l.fermes as unknown[]).map((f) => jour(f, maintenant, false))
  // Un rendez-vous et le créneau souhaité d'une demande (« J+2 10:00 ») ; un horodatage « J-0 08:30 » d'aujourd'hui.
  if ('quand' in l) l.quand = moment(l.quand, maintenant)
  // La fin d'une session de formation (« J+15 17:00 »).
  if ('fin' in l) l.fin = moment(l.fin, maintenant)
  if (Array.isArray(l.creneaux)) l.creneaux = (l.creneaux as unknown[]).map((c) => moment(c, maintenant))
  // Une mission : ses étapes (échéance « J+10 »), ses livrables déposés, ses dates ; un devis envoyé.
  // Un entretien d'embauche : proposé, confirmé, terminé (« J-2 09:00 ») ; son compte rendu.
  for (const k of ['envoyeLe', 'accepteeLe', 'termineeLe', 'confirmeeLe', 'repondueLe', 'proposeLe', 'confirmeLe', 'termineLe', 'annuleLe']) if (k in l) l[k] = horodatage(l[k], maintenant)
  if (l.compteRendu && typeof l.compteRendu === 'object') l.compteRendu = { ...(l.compteRendu as Record<string, unknown>), le: horodatage((l.compteRendu as Record<string, unknown>).le, maintenant) }
  // La période souhaitée d'une demande de mission (« J+20 » au « J+45 »).
  if (l.periode && typeof l.periode === 'object') {
    const p = l.periode as Record<string, unknown>
    l.periode = { du: jour(p.du, maintenant, false), au: jour(p.au, maintenant, false) }
  }
  if (Array.isArray(l.etapes)) l.etapes = (l.etapes as Record<string, unknown>[]).map((e) => ({ ...e, echeance: jour(e.echeance, maintenant, false) }))
  if (Array.isArray(l.livres)) l.livres = (l.livres as Record<string, unknown>[]).map((x) => ({ ...x, le: horodatage(x.le, maintenant) }))
  return l
}

async function donneesDeDepart(): Promise<Tables> {
  const tables: Record<string, unknown[]> = {}
  const maintenant = new Date()
  await Promise.all(
    COLLECTIONS.map(async (c) => {
      const charger = FICHIERS[`../fausses-donnees/${c}.json`]
      const lignes = charger ? await charger() : []
      tables[c] = lignes.map((l) => datesDeLaCopie(l, maintenant))
    }),
  )
  return tables as Tables
}

/** Le canal par lequel les onglets du même navigateur se préviennent qu'ils ont enregistré. */
const CANAL = 'yibolo:fausses-donnees'

export function createFauxSource(): DataSource {
  let tables: Tables = {}
  /** Les identifiants des données de départ de cette copie. */
  let depart: Depart = {}
  let timer: number | undefined
  /** Faux si le navigateur refuse d'enregistrer : les données restent alors en mémoire. */
  let enregistrable = true
  /**
   * Plusieurs onglets ouverts (une école dans l'un, une personne dans l'autre) :
   * chacun garde les données en mémoire. Sans ce canal, un onglet ne voyait
   * pas les changements de l'autre et les effaçait en enregistrant les siens.
   */
  const canal = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CANAL)

  const save = async () => {
    if (!enregistrable) return
    try {
      await ecrireValeur(CLE, { version: VERSION_DONNEES, tables, depart } satisfies Copie)
      canal?.postMessage(VERSION_DONNEES)
    } catch {
      enregistrable = false
    }
  }
  /** Enregistre, regroupé (une écriture toutes les 150 ms au plus). */
  const persist = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      timer = undefined
      void save()
    }, 150)
  }
  const flush = () => {
    if (timer === undefined) return
    window.clearTimeout(timer)
    timer = undefined
    void save()
  }
  const table = <K extends CollectionName>(c: K): Collections[K][] => (tables[c] ?? []) as Collections[K][]

  return {
    label: 'Fausses données',

    async init() {
      const copie = await lireValeur<Copie>(CLE).catch(() => {
        enregistrable = false
        return undefined
      })
      if (copie?.version === VERSION_DONNEES) {
        tables = copie.tables
        // Une copie d'avant le 2026-12-24 ne connaît pas ses données de départ : ce sont celles d'aujourd'hui (même version).
        if (copie.depart) depart = copie.depart
        else {
          depart = idsDe(await donneesDeDepart())
          await save()
        }
      } else {
        const nouvelles = await donneesDeDepart()
        // Les données de départ ont changé : on garde ce que le testeur avait ajouté (une copie qui ne connaît pas ses données de départ est refaite).
        tables = copie?.depart ? avecLesAjouts(nouvelles, copie, copie.depart) : nouvelles
        depart = idsDe(nouvelles)
        await save()
      }
      // L'ancienne base SQLite ne sert plus.
      void effacerValeur(ANCIENNE_CLE_SQLITE).catch(() => {})
      // Ne rien perdre si l'onglet se ferme juste après une modification.
      window.addEventListener('pagehide', flush)
    },

    async list(collection) {
      return [...table(collection)]
    },

    async put(collection, item) {
      const liste = table(collection)
      const i = liste.findIndex((x) => x.id === item.id)
      // Un ajout passe avant les données de départ.
      ;(tables as Record<string, unknown[]>)[collection] = i >= 0 ? liste.map((x, k) => (k === i ? item : x)) : [item, ...liste]
      persist()
    },

    async remove(collection, id) {
      ;(tables as Record<string, unknown[]>)[collection] = table(collection).filter((x) => x.id !== id)
      persist()
    },

    async reset() {
      tables = await donneesDeDepart()
      depart = idsDe(tables)
      await save()
    },

    surChangementExterne(rappel) {
      canal?.addEventListener('message', (ev: MessageEvent<string>) => {
        if (ev.data !== VERSION_DONNEES) return
        void (async () => {
          // Un enregistrement de cet onglet est en attente (moins de 150 ms) : il passera après et préviendra l'autre onglet.
          if (timer !== undefined) return
          const copie = await lireValeur<Copie>(CLE).catch(() => undefined)
          if (copie?.version !== VERSION_DONNEES) return
          tables = copie.tables
          if (copie.depart) depart = copie.depart
          rappel()
        })()
      })
    },
  }
}
