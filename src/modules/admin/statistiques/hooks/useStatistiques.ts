import { useCollection } from '@/data'
import { useContenusDuSite } from '@/modules/admin/moderation/hooks/useContenusDuSite'
import { evolution, fenetre, points, type Periode } from '@/shared/utils/periodes'
import { compter, jour, premiers, serieJournaliere, sommer } from '@/modules/admin/statistiques/statistiquesCalculs'
import { useAutoEcoles, useEtablissements } from '@/data/hooks'
import { usePersonnes } from '@/modules/admin/hooks/usePersonnes'

/**
 * Les chiffres des quatre onglets des statistiques, calculés à partir des
 * données sur la période choisie (rien n'est recopié du canevas). Les libellés
 * fixes sont traduits par les onglets.
 */

/** Audience : visites de la plateforme, jours, sources. */
export function useStatsAudience(periode: Periode) {
  const stats = useCollection('statistiquesJournalieres')
  const sources = useCollection('sourcesVisites')
  const visites = serieJournaliere(stats, 'visites', periode)
  const tries = [...visites.jours].sort((a, b) => b.valeur - a.valeur)
  // Visites par jour de la semaine (lundi d'abord).
  const parJourSemaine = Array.from({ length: 7 }, () => 0)
  for (const j of visites.jours) parJourSemaine[(new Date(`${j.date}T12:00:00Z`).getUTCDay() + 6) % 7] += j.valeur
  return {
    visites,
    moyenne: visites.jours.length ? Math.round(visites.total / visites.jours.length) : 0,
    plusFrequente: tries[0] ?? null,
    plusCalme: tries.at(-1) ?? null,
    sources: sources.map((s) => ({ nom: s.nom, valeur: s.partSite })),
    // Un lundi connu (2026-11-23) pour nommer les jours dans la langue choisie.
    joursSemaine: parJourSemaine.map((valeur, i) => ({ date: `2026-11-${23 + i}`, valeur })),
  }
}

/** École : établissements, formations, vues des fiches, notes. */
export function useStatsEcole(periode: Periode) {
  const stats = useCollection('statistiquesJournalieres')
  const ecoles = useEtablissements({ avecSuspendus: true })
  const autoEcoles = useAutoEcoles({ avecSuspendus: true })
  const formations = useCollection('formations')
  const avisEcoles = useCollection('avisEtablissements')
  const avisAuto = useCollection('avisAutoEcoles')
  const f = fenetre(periode)
  // Une formation enregistrée est publiée (pas de brouillon).
  const publiees = formations
  const notes = [...avisEcoles.map((a) => a.note), ...avisAuto.map((a) => a.note)]
  const typeDe = new Map(ecoles.map((e) => [e.id, e.type]))
  const moyenne = (liste: number[]) => (liste.length ? Math.round((liste.reduce((s, n) => s + n, 0) / liste.length) * 10) / 10 : 0)
  const notesParType = new Map<string, number[]>()
  for (const a of avisEcoles) {
    const type = typeDe.get(a.etablissementId)
    if (type) notesParType.set(type, [...(notesParType.get(type) ?? []), a.note])
  }
  if (avisAuto.length) notesParType.set('Auto-école', avisAuto.map((a) => a.note))
  return {
    ecoles: ecoles.length,
    autoEcoles: autoEcoles.length,
    publiees: publiees.length,
    nouvellesFormations: publiees.filter((x) => x.publieeLe && jour(x.publieeLe) >= f.debut && jour(x.publieeLe) <= f.fin).length,
    vuesFiches: serieJournaliere(stats, 'visitesFil', periode),
    note: { moyenne: moyenne(notes), avis: notes.length },
    /** Types des données : « IPES », « CFP », « Autre », « Auto-école » (traduits par l'onglet). */
    parType: [...compter(ecoles, (e) => e.type), ...(autoEcoles.length ? [{ nom: 'Auto-école', valeur: autoEcoles.length }] : [])].sort((a, b) => b.valeur - a.valeur),
    parRegion: compter([...ecoles, ...autoEcoles], (e) => e.region),
    parDomaine: premiers(compter(publiees, (x) => x.domaine), 7),
    parDiplome: compter(publiees, (x) => x.diplome),
    notesParType: [...notesParType.entries()].map(([nom, liste]) => ({ nom, valeur: moyenne(liste) })).sort((a, b) => b.valeur - a.valeur),
  }
}

/** Accueil : publications, lectures, j'aime, commentaires. */
export function useStatsAccueil(periode: Periode) {
  const stats = useCollection('statistiquesJournalieres')
  const publications = useCollection('publications')
  const experts = useCollection('experts')
  const domaines = useCollection('domainesExpertise')
  const sujets = useCollection('sujetsPublication')
  const commentaires = useContenusDuSite().commentaires.map((c) => c.vue)
  const publiees = publications.filter((p) => p.statut === 'publiee')
  const expertDe = new Map(experts.map((e) => [e.id, e]))
  const domaineDe = new Map(domaines.map((d) => [d.id, d.nom]))
  const sujetDe = new Map(sujets.map((s) => [s.id, s.nom]))
  const titre = (texte: string, t?: string) => t ?? texte.split('\n')[0] ?? texte
  return {
    publications: publiees.length,
    experts: new Set(publiees.filter((p) => p.auteurType === 'expert').map((p) => p.auteurId)).size,
    lectures: serieJournaliere(stats, 'lectures', periode),
    jaimes: publiees.reduce((s, p) => s + p.jaimes, 0),
    commentaires: { total: commentaires.length, masques: commentaires.filter((c) => c.statut !== 'Visible').length },
    parDomaine: compter(publiees.flatMap((p) => expertDe.get(p.auteurId)?.domaines ?? []), (id) => domaineDe.get(id)),
    sujets: { total: sujets.length, lignes: compter(publiees.flatMap((p) => p.sujets), (s) => sujetDe.get(s) ?? s).slice(0, 6) },
    // Sans lecture enregistrée, les deux listes restent vides (« Pas encore de données »).
    expertsLus: sommer(publiees, (p) => expertDe.get(p.auteurId)?.nom, (p) => p.lectures).filter((l) => l.valeur > 0),
    plusLues: publiees
      .filter((p) => p.lectures > 0)
      .sort((a, b) => b.lectures - a.lectures)
      .slice(0, 5)
      .map((p) => ({ nom: titre(p.texte, p.titre), valeur: p.lectures })),
  }
}

/** Comptes : total, nouveaux, actifs, suspendus, répartitions. */
export function useStatsComptes(periode: Periode) {
  const personnes = usePersonnes()
  const ecoles = useEtablissements({ avecSuspendus: true })
  const autoEcoles = useAutoEcoles({ avecSuspendus: true })
  const experts = useCollection('experts')
  const entreprises = useCollection('entreprises')
  const statuts = useCollection('statutsComptes')
  const villes = useCollection('villes')
  const f = fenetre(periode)
  const trente = fenetre('30')
  const total = personnes.length + ecoles.length + autoEcoles.length + experts.length + entreprises.length
  const inscritsPar = new Map<string, number>()
  for (const p of personnes) inscritsPar.set(jour(p.inscritLe), (inscritsPar.get(jour(p.inscritLe)) ?? 0) + 1)
  const entre = (debut: string, fin: string) => personnes.filter((p) => jour(p.inscritLe) >= debut && jour(p.inscritLe) <= fin).length
  const nouveaux = entre(f.debut, f.fin)
  const suspendus = (ids: Set<string>) => statuts.filter((s) => s.statut === 'Suspendu' && ids.has(s.id)).length
  const suspension = {
    personnes: personnes.filter((p) => p.statut === 'Suspendu').length,
    ecoles: suspendus(new Set([...ecoles, ...autoEcoles].map((e) => e.id))),
    consultants: suspendus(new Set(experts.map((e) => e.id))),
  }
  const totalSuspendus = suspension.personnes + suspension.ecoles + suspension.consultants
  const regionDe = new Map(villes.map((v) => [v.nom, v.region]))
  const regions = compter(personnes, (p) => regionDe.get(p.ville))
  const connues = regions.reduce((s, l) => s + l.valeur, 0)
  const principales = premiers(regions, 5)
  // Les villes hors de la liste des villes rejoignent « Autres régions ».
  const autres = (principales.reste?.valeur ?? 0) + (personnes.length - connues)
  return {
    total,
    croissance: evolution(total, total - nouveaux),
    nouveaux: { total: nouveaux, evolution: evolution(nouveaux, entre(f.debutAvant, f.finAvant)), points: points(periode, (j) => inscritsPar.get(j) ?? 0) },
    /** Personnes actives sur les 30 derniers jours (les autres comptes n'ont pas de date d'activité). */
    actifs: personnes.filter((p) => jour(p.derniereActivite) >= trente.debut).length,
    suspension,
    totalSuspendus,
    parType: { personnes: personnes.length, ecoles: ecoles.length, autoEcoles: autoEcoles.length, consultants: experts.length, entreprises: entreprises.length },
    parRegion: { lignes: principales.lignes, autres },
    personnes: personnes.length,
  }
}
