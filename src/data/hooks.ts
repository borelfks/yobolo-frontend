import { useState } from 'react'
import { addDays, format, isSameDay, startOfDay, subDays } from 'date-fns'
import type { AutoEcole, AvisAutoEcole, AvisConsultant, AvisEtablissement, Candidature, Compte, ElementNomenclature, Entreprise, Etablissement, Evenement, Expert, Formation, InscriptionAutoEcole, Offre, PermisCode, ProfilPro, ProvenanceVisite, ServiceConsultant, TypeSlug } from '@/shared/types'
import { consultantVisible, prixDeDepart } from '@/shared/utils/consultation'
import { etatOffre, type EtatOffre } from '@/shared/utils/emploi'
import { actifsDansLOrdre } from '@/shared/utils/referentiels'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { CLE_FIL, lirePageDuFil, type FiltresFil } from './fil'
import { POUR_TOUS, useCollection, type Collections } from './index'

/**
 * Lectures par sujet, pour les écrans : toutes les données viennent de la
 * base (aucune n'est écrite dans le code). Elles se mettent à jour seules
 * après une écriture (`data.create / update / remove`).
 *
 * Comme avant, un identifiant inconnu renvoie le premier élément (la démo
 * n'a pas d'écran « introuvable »).
 *
 * Les chiffres (notes, nombres d'avis, de formations, d'établissements…) sont
 * **calculés** à partir des lignes de la base, jamais recopiés (décision du
 * 2026-11-25 : « je veux les vraies données »).
 */

/* --- Calculs ------------------------------------------------------------- */

/** Moyenne arrondie au dixième (0 sans note). */
function moyenne(notes: number[]) {
  return notes.length ? Math.round((notes.reduce((s, n) => s + n, 0) / notes.length) * 10) / 10 : 0
}


/** Un établissement avec ses vrais chiffres : note et nombre d'avis, formations publiées. */
function avecChiffres(e: Etablissement, avis: AvisEtablissement[], formations: Formation[]): Etablissement {
  const siens = avis.filter((a) => a.etablissementId === e.id)
  return { ...e, note: moyenne(siens.map((a) => a.note)), avis: siens.length, formations: formations.filter((f) => f.etablissementId === e.id).length }
}

/** Une auto-école (ligne « Auto-école » de `etablissements`) sous la forme des pages publiques, avec ses vrais chiffres : note et nombre d'avis, candidats inscrits, agrément. */
function versAutoEcole(e: Etablissement, avis: AvisAutoEcole[], inscriptions: InscriptionAutoEcole[], agreees: Set<string>): AutoEcole {
  const siens = avis.filter((x) => x.autoEcoleId === e.id)
  return {
    id: e.id,
    nom: e.nom,
    region: e.region,
    departement: e.departement,
    ville: e.ville,
    quartier: e.quartier,
    vedette: e.vedette,
    image: e.couverture ?? e.image,
    logo: e.logo ?? e.vignette,
    permis: e.permis ?? [],
    creation: Number(e.anneeCreation) || 0,
    telephone: e.telephone,
    autresTelephones: e.autresTelephones,
    whatsapp: e.whatsapp,
    email: e.email,
    site: e.siteWeb ?? '',
    adresse: e.adresse,
    position: e.position,
    description: e.description,
    atouts: e.atouts ?? [],
    tarifs: e.tarifs ?? {},
    inclus: e.inclus ?? [],
    agreee: agreees.has(e.id),
    sigle: e.sigle || undefined,
    lieuDit: e.lieuDit,
    mediaPresentation: e.mediaPresentation,
    horaires: e.horaires,
    note: moyenne(siens.map((x) => x.note)),
    avis: siens.length,
    formes: inscriptions.filter((i) => i.autoEcoleId === e.id && i.statut !== 'Annulée').length,
  }
}

/** Une ligne de `etablissements` est une auto-école. */
const estAutoEcole = (e: Pick<Etablissement, 'type'>) => e.type === 'Auto-école'

/** Répartition des notes (5 → 1 étoiles), en pourcentage des avis. */
function repartition(notes: number[]) {
  return [5, 4, 3, 2, 1].map((etoiles) => ({ etoiles, pct: notes.length ? Math.round((notes.filter((n) => Math.round(n) === etoiles).length / notes.length) * 100) : 0 }))
}

const pourCet = (cible: string) => (x: { etablissementId: string }) => x.etablissementId === cible || x.etablissementId === POUR_TOUS

/* --- Ce que l'équipe YIBOLO masque ou suspend ----------------------------- */

/** Les tables dont l'équipe YIBOLO peut masquer une ligne (administration › Modération). */
type TableModerable = 'publications' | 'commentaires' | 'avisEtablissements' | 'avisAutoEcoles' | 'actualites' | 'documents' | 'medias' | 'offres' | 'formations' | 'servicesConsultant' | 'avisConsultants'

/** Les lignes d'une table que le site affiche : sans celles masquées par l'équipe YIBOLO (table `moderations`, clé « table:id »). */
export function useVisibles<K extends TableModerable>(table: K): Collections[K][] {
  const masques = new Set(useCollection('moderations').map((m) => m.id))
  const lignes = useCollection(table)
  return masques.size ? lignes.filter((l) => !masques.has(`${table}:${l.id}`)) : lignes
}

/** Les comptes, établissements et consultants suspendus par l'équipe YIBOLO (table `statutsComptes`). */
export function useSuspendus() {
  return new Set(useCollection('statutsComptes').filter((s) => s.statut === 'Suspendu').map((s) => s.id))
}

/* --- Écoles --------------------------------------------------------------- */

/**
 * Les établissements (IPES, CFP, Autres) ; les auto-écoles, rangées dans la
 * même table, se lisent avec `useAutoEcoles`. Un établissement suspendu par
 * l'équipe YIBOLO n'est plus montré au public (`avecSuspendus` : l'administration).
 */
export function useEtablissements({ avecSuspendus = false } = {}) {
  const avis = useVisibles('avisEtablissements')
  const formations = useCollection('formations')
  const suspendus = useSuspendus()
  return useCollection('etablissements')
    .filter((e) => !estAutoEcole(e) && (avecSuspendus || !suspendus.has(e.id)))
    .map((e) => avecChiffres(e, avis, formations))
}

export function useEtablissement(id?: string) {
  const avis = useVisibles('avisEtablissements')
  const avisAE = useVisibles('avisAutoEcoles')
  const formations = useCollection('formations')
  const all = useCollection('etablissements')
  const e = avecChiffres(all.find((x) => x.id === id) ?? all[0]!, avis, formations)
  // Une auto-école : sa note et son nombre d'avis viennent de ses propres avis.
  if (!estAutoEcole(e)) return e
  const siens = avisAE.filter((a) => a.autoEcoleId === e.id)
  return { ...e, note: moyenne(siens.map((a) => a.note)), avis: siens.length }
}

/** Les formations ; une formation masquée par l'équipe YIBOLO (fiche de l'école dans l'admin) n'est plus montrée. */
/**
 * Le domaine d'une formation : celui de sa filière dans la nomenclature des
 * formations tenue par l'admin (Référentiels › Formations ; décision du
 * 2026-12-21 : une seule liste de domaines). On remonte de son option ou de sa
 * spécialité jusqu'au domaine ; sinon on cherche sa filière par son nom. Un
 * cours de langue (hors nomenclature) garde son domaine : sa langue.
 */
export function domaineSelonNomenclature(nomenclature: ElementNomenclature[]) {
  const parId = new Map(nomenclature.map((e) => [e.id, e]))
  const filieres = new Map(nomenclature.filter((e) => e.niveau === 'filiere').map((e) => [e.nom, e]))
  const domaineAuDessus = (depart?: ElementNomenclature) => {
    let x = depart
    while (x && x.niveau !== 'domaine') x = x.parentId ? parId.get(x.parentId) : undefined
    return x?.nom
  }
  return (f: Pick<Formation, 'optionId' | 'specialiteId' | 'filiere' | 'domaine'>) =>
    domaineAuDessus(parId.get(f.optionId ?? f.specialiteId ?? '')) ?? domaineAuDessus(filieres.get(f.filiere)) ?? f.domaine
}

/** Les formations publiées (non masquées), avec le domaine de leur filière dans la nomenclature. */
export function useFormations() {
  const domaineDe = domaineSelonNomenclature(useCollection('nomenclatureFormations'))
  return useVisibles('formations').map((f) => {
    const domaine = domaineDe(f)
    return domaine === f.domaine ? f : { ...f, domaine }
  })
}

export function useFormation(id?: string) {
  const all = useFormations()
  return all.find((f) => f.id === id) ?? all[0]!
}

export function useFormationsOf(etablissementId: string) {
  return useFormations().filter((f) => f.etablissementId === etablissementId)
}

/** Les avis d'un établissement (les siens seulement : ses chiffres en sont tirés). */
export function useAvisEtablissement(etablissementId: string) {
  return useVisibles('avisEtablissements').filter((a) => a.etablissementId === etablissementId)
}

/**
 * Les avis reçus par une école de l'espace pro, établissement ou auto-école
 * (tableau de bord, statistiques) : l'essentiel de chacun.
 */
export function useAvisRecus(etablissementId: string) {
  const etab = useVisibles('avisEtablissements').filter((a) => a.etablissementId === etablissementId)
  const ae = useVisibles('avisAutoEcoles').filter((a) => a.autoEcoleId === etablissementId)
  return [...etab, ...ae].map((a) => ({ id: a.id, nom: a.nom, note: a.note, le: a.le, reponse: a.reponse }))
}

/** Répartition des notes d'un établissement, tirée de ses avis. */
export function useRepartitionEtablissement(etablissementId: string) {
  return repartition(useAvisEtablissement(etablissementId).map((a) => a.note))
}

/* --- Auto-écoles ---------------------------------------------------------- */

/** Les auto-écoles (lignes « Auto-école » de `etablissements`), sous la forme des pages publiques ; suspendues : seulement pour l'administration (`avecSuspendus`). */
export function useAutoEcoles({ avecSuspendus = false } = {}) {
  const suspendus = useSuspendus()
  const avis = useVisibles('avisAutoEcoles')
  const inscriptions = useCollection('inscriptionsAutoEcole')
  // « Agréée » : au moins un accord enregistré (agrément du ministère des Transports, Profil › Agrément & documents).
  const agreees = new Set(useCollection('accordsEtablissement').map((a) => a.etablissementId))
  return useCollection('etablissements')
    .filter((e) => estAutoEcole(e) && (avecSuspendus || !suspendus.has(e.id)))
    .map((e) => versAutoEcole(e, avis, inscriptions, agreees))
}

export function useAutoEcole(id?: string) {
  const all = useAutoEcoles()
  return all.find((a) => a.id === id) ?? all[0]!
}

/** Les sessions de permis d'une auto-école (toutes sans identifiant), de la plus proche à la plus lointaine. */
export function useSessions(autoEcoleId?: string) {
  return useCollection('sessions').filter((s) => !autoEcoleId || s.autoEcoleId === autoEcoleId)
}

/** Les avis d'une auto-école (les siens seulement : ses chiffres en sont tirés). */
export function useAvisAutoEcole(autoEcoleId: string) {
  return useVisibles('avisAutoEcoles').filter((a) => a.autoEcoleId === autoEcoleId)
}

/** Répartition des notes d'une auto-école, tirée de ses avis. */
export function useRepartitionAutoEcole(autoEcoleId: string) {
  return repartition(useAvisAutoEcole(autoEcoleId).map((a) => a.note))
}

/* --- Espace pro ------------------------------------------------------------ */

export function useActualites(etablissementId: string) {
  return useVisibles('actualites').filter(pourCet(etablissementId))
}

export function useActualite(id?: string) {
  const all = useVisibles('actualites')
  return all.find((a) => a.id === id) ?? all[0]!
}

export function useDocuments(etablissementId: string) {
  return useVisibles('documents').filter(pourCet(etablissementId))
}

export function useFaq(etablissementId: string) {
  return useCollection('faq').filter(pourCet(etablissementId))
}

export function useUtilisateurs(etablissementId: string) {
  return useCollection('utilisateurs').filter(pourCet(etablissementId))
}

export function useParametres(etablissementId: string) {
  return useCollection('parametres').find((p) => p.id === etablissementId)?.valeurs ?? {}
}

/** Les préinscriptions reçues par un établissement (pas celles que le candidat a annulées). */
export function usePreinscriptionsRecues(etablissementId: string) {
  return useCollection('preinscriptions').filter((p) => p.etablissementId === etablissementId && p.statut !== 'Annulée')
}

/* --- Comptes ---------------------------------------------------------------- */

export function useComptes() {
  return useCollection('comptes')
}

/* --- Données de référence ------------------------------------------------- */

/** Les établissements visibles d'un type et leurs formations publiées. */
function useDuType(slug: TypeSlug) {
  const type = useCollection('typesEcole').find((t) => t.id === slug)?.type
  const etablissements = useEtablissements().filter((e) => e.type === type)
  const ids = new Set(etablissements.map((e) => e.id))
  const formations = useFormations().filter((f) => ids.has(f.etablissementId))
  return { etablissements, formations }
}

/** Les chiffres de tous les types d'école, calculés. */
export function useTypesEcole() {
  const etablissements = useEtablissements()
  const formations = useFormations()
  const diplomes = useCollection('diplomes')
  return useCollection('typesEcole').map((t) => {
    const ids = new Set(etablissements.filter((e) => e.type === t.type).map((e) => e.id))
    const siennes = formations.filter((f) => ids.has(f.etablissementId))
    const connus = diplomes.filter((d) => d.typeSlug === t.id).map((d) => d.nom)
    const autres = siennes.filter((f) => !connus.includes(f.diplome)).length
    return { ...t, count: ids.size, filieres: new Set(siennes.map((f) => f.filiere)).size, diplomes: siennes.length, autresDiplomes: autres || undefined }
  })
}

/** Chiffres d'un type d'école (IPES, CFP, Autres), calculés. */
export function useTypeEcole(slug: TypeSlug) {
  return useTypesEcole().find((t) => t.id === slug)!
}

/** Nombres des tuiles de l'annuaire École (`toutes`, `IPES`, `CFP`, `Auto-école`, `Autre`), calculés. */
export function useTuilesAnnuaire() {
  const etablissements = useEtablissements()
  const autoEcoles = useAutoEcoles().length
  const parType = (type: string) => (type === 'Auto-école' ? autoEcoles : etablissements.filter((e) => e.type === type).length)
  return useCollection('tuilesAnnuaire').map((tuile) => ({ ...tuile, count: tuile.id === 'toutes' ? etablissements.length + autoEcoles : parType(tuile.id) }))
}

/** Les diplômes d'un type, avec le nombre de formations publiées qui y mènent. */
export function useDiplomes(slug: TypeSlug) {
  const { formations } = useDuType(slug)
  return useCollection('diplomes')
    .filter((d) => d.typeSlug === slug)
    .map((d) => ({ ...d, count: formations.filter((f) => f.diplome === d.nom).length }))
}

/** Nombre d'établissements visibles d'un type, par région et par ville. */
export function useEtablissementsParLieu(slug: TypeSlug) {
  const { etablissements } = useDuType(slug)
  const parRegion: Record<string, number> = {}
  const parVille: Record<string, number> = {}
  for (const e of etablissements) {
    parRegion[e.region] = (parRegion[e.region] ?? 0) + 1
    parVille[e.ville] = (parVille[e.ville] ?? 0) + 1
  }
  return { total: etablissements.length, parRegion, parVille }
}

export function useRegions() {
  return useCollection('regions')
}

export function useVilles() {
  return useCollection('villes')
}

export function useQuartiers() {
  return useCollection('quartiers')
}

/** Le découpage officiel : départements et arrondissements (sélection géographique). */
/**
 * Les villes du découpage géographique de l'admin (celles de ses
 * arrondissements, une fois chacune), rangées par région, pour choisir une
 * ville seule avec une recherche (`ListeDeroulante recherche` ; demande du
 * 2026-12-28 : « partout où on sélectionne la ville sans la région »).
 * `pays` : seulement celles de ce pays.
 */
export function useVillesDuDecoupage(pays?: string) {
  const regions = useCollection('regions')
  const departements = useCollection('departements')
  const arrondissements = useCollection('arrondissements')
  const vues = new Set<string>()
  const liste: { value: string; label: string; groupe: string }[] = []
  for (const a of arrondissements) {
    const region = regions.find((r) => r.nom === departements.find((d) => d.id === a.departement)?.region)
    if (!a.ville || !region || (pays && region.pays !== pays) || vues.has(a.ville)) continue
    vues.add(a.ville)
    liste.push({ value: a.ville, label: a.ville, groupe: region.nom })
  }
  return liste.sort((x, y) => x.groupe.localeCompare(y.groupe, 'fr') || x.label.localeCompare(y.label, 'fr'))
}

export function useDecoupage() {
  return { regions: useCollection('regions'), departements: useCollection('departements'), arrondissements: useCollection('arrondissements') }
}

/** Les albums de la galerie d'un établissement : une photo chacun (celle qui s'affiche). */

/** Le programme (semestres) d'une formation : vide tant que l'établissement ne l'a pas donné. */
export function useProgramme(formationId: string) {
  return useCollection('programme').filter((s) => s.formationId === formationId)
}

/** Les permis (A à E), dans l'ordre de la base. */
export function usePermisListe() {
  return useCollection('permis')
}

/** Les permis indexés par code (`permis.B`…). */
export function usePermisCatalogue() {
  return Object.fromEntries(usePermisListe().map((p) => [p.code, p])) as Record<PermisCode, (ReturnType<typeof usePermisListe>)[number]>
}

/** Les rôles d'une équipe ; `pour` : ceux d'une école ou d'une entreprise. */
export function useRoles(pour?: 'ecole' | 'entreprise' | 'consultant') {
  return useCollection('roles').filter((r) => !pour || !r.pour || r.pour === pour)
}

/** Les événements de sécurité d'un compte (connexions, tentatives échouées, mots de passe changés), du plus récent au plus ancien. */
export function useActiviteSecurite(compteId?: string) {
  return useCollection('activiteSecurite')
    .filter((a) => a.compteId === compteId)
    .toSorted((a, b) => b.le.localeCompare(a.le))
}

/* --- Statistiques de l'espace pro : mesurées, jamais inventées ------------- */

const PROVENANCES: ProvenanceVisite[] = ['annuaire', 'recherche', 'favoris', 'accueil', 'direct']

/** Les événements réels des pages publiques d'un établissement (vues, téléchargements). */
export function useEvenements(etablissementId: string) {
  return useCollection('evenements').filter((e) => e.etablissementId === etablissementId)
}

const instantDe = (e: Pick<Evenement, 'le'>) => new Date(e.le).getTime()

/** Nombre sur la période et progression (en %) par rapport à la période d'avant ; `null` s'il n'y avait rien avant. */
function surLaPeriode(instants: number[], jours: number, maintenant: number) {
  const debut = subDays(maintenant, jours).getTime()
  const valeur = instants.filter((x) => x >= debut).length
  const avant = instants.filter((x) => x >= subDays(maintenant, 2 * jours).getTime() && x < debut).length
  return { valeur, tendance: avant > 0 ? Math.round(((valeur - avant) / avant) * 100) : null }
}

/** « 09:12 » */
const heureDe = (x: number) => format(x, 'HH:mm')

/**
 * Les statistiques d'un établissement sur les `jours` derniers jours, calculées
 * à partir de ce qui s'est réellement passé : vues de sa fiche (et leur
 * provenance), vues de ses formations, téléchargements de ses documents, avis
 * reçus. Courbe jour par jour (semaine par semaine au-delà d'un mois).
 */
export function useStatistiques(etablissementId: string, jours: number, maintenant: number) {
  const evenements = useEvenements(etablissementId)
  const avis = useAvisRecus(etablissementId)
  const debut = subDays(maintenant, jours).getTime()
  // Une école : les vues de sa fiche ; une entreprise : les vues de ses offres.
  const vues = evenements.filter((e) => e.type === 'vue' || e.type === 'vueOffre')
  const telechargements = evenements.filter((e) => e.type === 'telechargement')
  const dansLaPeriode = (e: Evenement) => instantDe(e) >= debut

  // La courbe : un point par jour (par semaine au-delà de 31 jours), du plus ancien au plus récent.
  const pas = jours > 31 ? 7 : 1
  // Jusqu'à minuit ce soir.
  const fin = startOfDay(addDays(maintenant, 1))
  const points = Math.ceil(jours / pas)
  const serie = Array.from({ length: points }, (_, i) => {
    const jusqua = subDays(fin, (points - 1 - i) * pas).getTime()
    const depuis = subDays(jusqua, pas).getTime()
    return { id: String(depuis), le: new Date(depuis).toISOString(), value: vues.filter((v) => instantDe(v) >= depuis && instantDe(v) < jusqua).length }
  })

  const vuesPeriode = vues.filter(dansLaPeriode)
  const sources = PROVENANCES.map((p) => ({ id: p, value: vuesPeriode.filter((v) => (v.provenance ?? 'direct') === p).length })).filter((x) => x.value > 0)
  const vuesFormations: Record<string, number> = {}
  for (const e of evenements.filter((x) => x.type === 'vueFormation' && dansLaPeriode(x) && x.formationId)) vuesFormations[e.formationId!] = (vuesFormations[e.formationId!] ?? 0) + 1
  // Les vues de chaque offre d'une entreprise.
  for (const e of evenements.filter((x) => x.type === 'vueOffre' && dansLaPeriode(x) && x.offreId)) vuesFormations[e.offreId!] = (vuesFormations[e.offreId!] ?? 0) + 1

  // Activité d'aujourd'hui et d'hier : avis reçus et téléchargements réels.
  const jourDe = (x: number) => (isSameDay(x, maintenant) ? 'today' : isSameDay(x, subDays(maintenant, 1)) ? 'yesterday' : null)
  const recents = [
    ...avis.map((a) => ({ id: 'reviews' as const, x: new Date(a.le).getTime() })),
    ...telechargements.map((e) => ({ id: 'downloads' as const, x: instantDe(e) })),
  ]
  const activites: { id: 'reviews' | 'downloads'; jour: 'today' | 'yesterday'; count: number; heure: string }[] = []
  for (const jour of ['today', 'yesterday'] as const) {
    for (const id of ['reviews', 'downloads'] as const) {
      const siens = recents.filter((r) => r.id === id && jourDe(r.x) === jour)
      if (siens.length) activites.push({ id, jour, count: siens.length, heure: heureDe(Math.max(...siens.map((r) => r.x))) })
    }
  }

  return {
    vues: surLaPeriode(vues.map(instantDe), jours, maintenant),
    telechargements: surLaPeriode(telechargements.map(instantDe), jours, maintenant),
    serie,
    sources,
    vuesFormations,
    activites,
  }
}

export function useMedias(etablissementId: string) {
  return useVisibles('medias').filter(pourCet(etablissementId))
}

/** Les titres proposés pour les photos et vidéos d'une galerie (Profil › Médias) : ceux des établissements ou ceux des auto-écoles. */
export function useRubriquesGalerie(pour: 'etablissement' | 'auto-ecole' = 'etablissement') {
  return useCollection('rubriquesGalerie').filter((r) => (pour === 'auto-ecole' ? r.pour === 'auto-ecole' : !r.pour))
}

export function useFormationsPopulaires(slug: TypeSlug) {
  return useCollection('formationsPopulaires').filter((f) => f.typeSlug === slug)
}


/* --- Accueil de l'utilisateur connecté ------------------------------------- */

export function useDomainesExpertise() {
  return useCollection('domainesExpertise')
}

/**
 * Les consultants montrés sur le site : ceux que YIBOLO a vérifiés et pas
 * suspendus, comme un établissement suspendu (l'admin lit toute la table).
 */
export function useExperts() {
  const suspendus = useSuspendus()
  return useCollection('experts').filter((e) => consultantVisible(e) && !suspendus.has(e.id))
}

/* --- Consultation : les consultants, leurs services et leurs avis ------------ */

/** Un consultant avec ce que montrent sa vignette et sa page : ses services en ligne, ses avis, sa note (calculée), son prix de départ, ses domaines. */
export type ConsultantResume = Expert & { services: ServiceConsultant[]; avis: AvisConsultant[]; note: number; nbAvis: number; prixMin: number; domainesNoms: string[] }

/** Les services que le site montre : actifs, et pas masqués par l'équipe YIBOLO. */
export function useServicesEnLigne() {
  return useVisibles('servicesConsultant').filter((s) => s.actif)
}

/** Rassemble un consultant et ce qui le concerne (services en ligne, avis visibles). */
function useResumer() {
  const services = useServicesEnLigne()
  const avis = useVisibles('avisConsultants')
  const domaines = useCollection('domainesExpertise')
  const villes = useCollection('villes')
  return (e: Expert): ConsultantResume => {
    const s = services.filter((x) => x.expertId === e.id)
    const a = avis.filter((x) => x.expertId === e.id).toSorted((x, y) => y.le.localeCompare(x.le))
    // Arrondie au dixième, comme partout (« 4,8 »).
    const note = a.length ? Math.round((a.reduce((t, x) => t + x.note, 0) / a.length) * 10) / 10 : 0
    // Sa région : celle qu'il a saisie, sinon celle de sa ville (filtre « Région » de la liste).
    const region = e.region ?? villes.find((v) => v.nom === e.ville)?.region
    return { ...e, region, services: s, avis: a, note, nbAvis: a.length, prixMin: prixDeDepart(s), domainesNoms: nomsDesDomaines(domaines, e.domaines) }
  }
}

/** Les consultants vérifiés par YIBOLO (liste « Consultation »). */
export function useConsultants(): ConsultantResume[] {
  const resumer = useResumer()
  return useExperts().map(resumer)
}

/** La page publique d'un consultant : vérifié et pas suspendu ; ou le consultant connecté lui-même (son aperçu, même en attente de vérification). */
export function useConsultantPublic(id: string, moi?: string): ConsultantResume | undefined {
  const resumer = useResumer()
  const visibles = useExperts()
  const tous = useCollection('experts')
  const e = visibles.find((x) => x.id === id) ?? (id === moi ? tous.find((x) => x.id === id) : undefined)
  return e ? resumer(e) : undefined
}

/** Les publications du fil (sans les brouillons). */
export function usePublications() {
  return useVisibles('publications').filter((p) => p.statut === 'publiee')
}

/**
 * Le fil de l'accueil, page par page (TanStack Query, `useInfiniteQuery`) :
 * la première page, puis la suivante à la demande (au défilement). Un
 * changement de filtre repart de la première page ; l'ancienne liste reste le
 * temps qu'elle arrive (`keepPreviousData`, l'écran montre alors des squelettes).
 */
export function usePagesDuFil(filtres: FiltresFil) {
  return useInfiniteQuery({
    queryKey: [...CLE_FIL, filtres],
    queryFn: ({ pageParam }) => lirePageDuFil(filtres, pageParam),
    initialPageParam: 0,
    getNextPageParam: (page) => page.suivante ?? undefined,
    placeholderData: keepPreviousData,
  })
}

/** Ce qu'un compte a mis de côté, du plus récemment enregistré au plus ancien. */
export function useEnregistrements(compteId?: string) {
  return useCollection('enregistrements')
    .filter((e) => e.compteId === compteId)
    .toSorted((a, b) => b.le.localeCompare(a.le))
}

export function useJaimes() {
  return useCollection('jaimes')
}

/* --- Fichiers, pièces, vidéos, notifications, commentaires ------------------ */

export function useFichiers() {
  return useCollection('fichiers')
}

export function usePiecesEtablissement(etablissementId: string) {
  return useCollection('piecesEtablissement').filter((p) => p.etablissementId === etablissementId)
}

/** La nomenclature des formations (secteur › domaine › filière › spécialité › option), dans l'ordre. */
export function useNomenclature() {
  return useCollection('nomenclatureFormations')
}

/** Les accords (de création et d'ouverture) d'un établissement, du plus ancien au plus récent (date de délivrance). */
export function useAccords(etablissementId: string) {
  return useCollection('accordsEtablissement')
    .filter((a) => a.etablissementId === etablissementId)
    .sort((a, b) => a.delivreLe.localeCompare(b.delivreLe))
}

/** Les vidéos d'un établissement ou d'une auto-école (celles « pour tous » comprises). */

export function useNotificationsCompte(compteId: string | undefined) {
  // Préinscription masquée (demande du porteur du projet, 2026-11-25) : ses notifications ne s'affichent plus.
  return useCollection('notificationsCompte')
    .filter((n) => (n.compteId === compteId || n.compteId === POUR_TOUS) && n.type !== 'preRegistration' && n.type !== 'session')
    .toSorted((a, b) => b.le.localeCompare(a.le))
}

/** Les libellés des sujets de publication. */
export function useSujetsPublication() {
  return useCollection('sujetsPublication')
}

/** Les vues des publications (une par compte et par publication). */
export function useLectures() {
  return useCollection('lectures')
}

export function useCommentaires(publicationId: string) {
  return useVisibles('commentaires').filter((c) => c.publicationId === publicationId)
}

/* --- Accueil connecté : carrousel ------------------------------------------- */

export function useBandeauxAccueil() {
  return useCollection('bandeauxAccueil')
}


/** Les avis écrits par un compte (Mon espace › Mes avis). */
export function useMesAvis(compteId?: string) {
  return {
    etablissements: useVisibles('avisEtablissements').filter((a) => !!compteId && a.compteId === compteId),
    autoEcoles: useVisibles('avisAutoEcoles').filter((a) => !!compteId && a.compteId === compteId),
  }
}

/** Les préinscriptions et inscriptions en auto-école envoyées par un compte (« Mes formations »). */
export function useMesInscriptions(compteId?: string) {
  return {
    preinscriptions: useCollection('preinscriptions').filter((p) => p.compteId === compteId),
    inscriptionsAutoEcole: useCollection('inscriptionsAutoEcole').filter((i) => i.compteId === compteId),
  }
}

/* --- Emploi : entreprises, offres, candidatures -------------------------- */

/** Les entreprises (toutes : l'administration les valide ; l'espace entreprise lit la sienne). */
export function useEntreprises() {
  return useCollection('entreprises')
}

/** Une entreprise par son identifiant. */
export function useEntreprise(id?: string) {
  return useCollection('entreprises').find((e) => e.id === id)
}

/** Les domaines d'activité proposés à une entreprise : ceux que l'admin garde actifs, dans son ordre (Référentiels). */
export function useDomainesActivite() {
  return actifsDansLOrdre(useCollection('domainesExpertise'))
}

/** Les offres d'une entreprise, de la plus récente à la plus ancienne. */
export function useOffresEntreprise(entrepriseId?: string) {
  return useCollection('offres')
    .filter((o) => o.entrepriseId === entrepriseId)
    .sort((a, b) => b.le.localeCompare(a.le))
}

/** Les candidatures reçues par une entreprise, de la plus récente à la plus ancienne. */
export function useCandidaturesEntreprise(entrepriseId?: string) {
  // Une candidature retirée par le candidat : l'entreprise en est prévenue et ne la voit plus.
  return useCollection('candidatures')
    .filter((c) => c.entrepriseId === entrepriseId && c.statut !== 'retiree')
    .sort((a, b) => b.le.localeCompare(a.le))
}

/**
 * Les offres que voit une personne (univers Emploi) : celles des entreprises
 * validées et non suspendues, sans celles masquées par l'équipe YIBOLO ni les
 * fermées, de la plus récente à la plus ancienne. L'état (date limite) se
 * calcule à l'affichage (`etatOffre`).
 */
export function useOffresPubliees() {
  const entreprises = useCollection('entreprises')
  const suspendus = useSuspendus()
  const ouvertes = new Set(entreprises.filter((e) => e.statut === 'Validée' && !suspendus.has(e.id)).map((e) => e.id))
  return useVisibles('offres')
    .filter((o) => ouvertes.has(o.entrepriseId))
    .sort((a, b) => b.le.localeCompare(a.le))
}

/** Une offre prête à afficher : l'offre, son entreprise, les noms de ses domaines et de ceux de l'entreprise, son état du jour. */
export type OffreResumee = Offre & { entreprise: Entreprise; domainesNoms: string[]; domainesEntreprise: string[]; etat: EtatOffre; /** Les noms de ses filières (nomenclature). */ filieresNoms: string[]; /** Le pays de sa région (« Cameroun »). */ pays?: string }

/**
 * Les noms des domaines d'activité (table `domainesExpertise`) pour une liste
 * d'identifiants, dans leur ordre : une entreprise ou un profil professionnel
 * en a plusieurs. Un domaine retiré depuis ne s'affiche pas.
 */
export function useNomsDomaines() {
  const domaines = useCollection('domainesExpertise')
  return (ids: string[] = []) => nomsDesDomaines(domaines, ids)
}

/** Les noms d'une liste de domaines, dans l'ordre des identifiants (pour un calcul qui a déjà la liste des domaines). */
export const nomsDesDomaines = (domaines: { id: string; nom: string }[], ids: string[] = []) => ids.flatMap((id) => domaines.find((d) => d.id === id)?.nom ?? [])

/**
 * Les offres que voit une personne (liste, fiche, favoris, candidatures),
 * avec leur entreprise et leur état du jour (`fermees` : aussi celles dont la
 * date limite est passée ou que l'entreprise a fermées).
 */
export function useOffresResumees({ fermees = false, toutes = false } = {}): OffreResumee[] {
  const publiees = useOffresPubliees()
  // L'administration lit toutes les offres (masquées, d'une entreprise non validée ou suspendue).
  const toutesLesOffres = useCollection('offres')
  const offres = toutes ? toutesLesOffres : publiees
  const entreprises = useCollection('entreprises')
  const noms = useNomsDomaines()
  const nomenclature = useCollection('nomenclatureFormations')
  const regions = useCollection('regions')
  const [aujourdhui] = useState(() => new Date())
  // Une filière renommée par l'admin l'est partout ; une filière retirée de la nomenclature ne s'affiche plus.
  const filieres = (ids: string[] = []) => ids.flatMap((id) => nomenclature.find((e) => e.id === id && e.niveau === 'filiere')?.nom ?? [])
  return offres.flatMap((o) => {
    const entreprise = entreprises.find((e) => e.id === o.entrepriseId)
    if (!entreprise) return []
    const etat = etatOffre(o, aujourdhui)
    if (!fermees && etat === 'fermee') return []
    return [{ ...o, entreprise, domainesNoms: noms(o.domaines), domainesEntreprise: noms(entreprise.domaines), etat, filieresNoms: filieres(o.filieres), pays: regions.find((r) => r.nom === o.region)?.pays }]
  })
}

/** Le profil professionnel d'un compte (table `profilsPro`), s'il en a un. */
export function useProfilPro(compteId?: string) {
  return useCollection('profilsPro').find((p) => p.compteId === compteId)
}

/** Les profils professionnels (administration : à valider ; entreprises : talents). */
export function useProfilsPro() {
  return useCollection('profilsPro')
}

/** Les candidatures envoyées par un compte, de la plus récente à la plus ancienne (« Mes candidatures »). */
export function useCandidaturesCompte(compteId?: string) {
  return useCollection('candidatures')
    .filter((c) => c.compteId === compteId)
    .sort((a, b) => b.le.localeCompare(a.le))
}

/** Un talent : un profil professionnel validé par YIBOLO et visible des entreprises, avec son compte et sa note (moyenne des avis des entreprises). */
export type Talent = { profil: ProfilPro; compte: Compte; note: number; avis: number }

/**
 * Les talents (espace entreprise › Talents) : les profils professionnels
 * validés, que la personne montre aux entreprises, sans les comptes
 * suspendus ; seulement les informations qu'elle leur montre (Mon profil ›
 * Confidentialité et visibilité : photo, poste ciblé, compétences, formation,
 * expérience). La note et le nombre d'avis sont calculés.
 */
export function useTalents(): Talent[] {
  const comptes = useCollection('comptes')
  const avis = useCollection('avisTalents')
  const suspendus = useSuspendus()
  return useCollection('profilsPro').flatMap((profil) => {
    const compte = comptes.find((c) => c.id === profil.compteId)
    if (!compte || profil.statut !== 'Validé' || !profil.visibilite.profil || suspendus.has(compte.id)) return []
    const siens = avis.filter((a) => a.talentId === compte.id)
    const note = siens.length ? Math.round((siens.reduce((s, a) => s + a.note, 0) / siens.length) * 10) / 10 : 0
    // Une information décochée n'est pas montrée aux entreprises.
    const v = profil.visibilite
    const montre: ProfilPro = {
      ...profil,
      photo: v.photo === false ? undefined : profil.photo,
      metiers: v.poste === false ? [] : profil.metiers,
      competences: v.competences === false ? [] : profil.competences,
      outils: v.competences === false ? [] : profil.outils,
      diplomes: v.formation === false ? [] : profil.diplomes,
      experiences: v.experience === false ? [] : profil.experiences,
      // « Afficher mon CV » décoché : les entreprises ne le téléchargent pas (2026-12-29).
      cvFichierId: v.cv === false ? undefined : profil.cvFichierId,
    }
    return [{ profil: montre, compte: v.photo === false ? { ...compte, avatar: '' } : compte, note, avis: siens.length }]
  })
}

/**
 * La photo d'une personne dans l'Emploi (talents, candidatures, entretiens) :
 * celle de son profil professionnel, sinon celle de son compte (2026-12-28 :
 * la photo du profil professionnel ne change pas celle du compte).
 */
export function usePhotoPro() {
  const profils = useCollection('profilsPro')
  return (compte?: { id: string; avatar?: string }) => (compte ? profils.find((p) => p.compteId === compte.id)?.photo || compte.avatar || undefined : undefined)
}

/** Les avis des entreprises sur un talent, du plus récent au plus ancien. */
export function useAvisTalent(talentId?: string) {
  return useCollection('avisTalents')
    .filter((a) => a.talentId === talentId)
    .sort((a, b) => b.le.localeCompare(a.le))
}

/** La répartition des étoiles des avis sur un talent (5 à 1, en %). */
export function useRepartitionTalent(talentId?: string) {
  return repartition(useAvisTalent(talentId).map((a) => a.note))
}

/**
 * « Profil vérifié » d'une candidature : pour une personne, ce qui était vrai à
 * l'envoi (profil professionnel validé) ; pour un consultant, sa vérification
 * par YIBOLO aujourd'hui (validé après avoir postulé, il porte la mention).
 */
export function useCandidatureVerifiee() {
  const experts = useCollection('experts')
  return (c: Pick<Candidature, 'compteId' | 'profilVerifie'>) => {
    const consultant = c.compteId ? experts.find((e) => e.compteId === c.compteId) : undefined
    return consultant ? consultantVisible(consultant) : !!c.profilVerifie
  }
}

/** Les langues proposées dans l'Emploi : celles que l'admin garde actives, dans son ordre (Référentiels › Emploi). */
export function useLanguesEmploi() {
  return actifsDansLOrdre(useCollection('languesEmploi')).map((l) => l.nom)
}
