import { useCollection } from '@/data'
import { evolution, fenetre, points, type Periode } from '@/shared/utils/periodes'
import { useContenusDuSite } from '@/modules/admin/moderation/hooks/useContenusDuSite'
import { nomsDesDomaines, useAutoEcoles, useEtablissements } from '@/data/hooks'
import { usePersonnes } from '@/modules/admin/hooks/usePersonnes'

/** Compte des éléments d'une liste par clé, triés du plus grand au plus petit. */
function compter<T>(liste: T[], cle: (x: T) => string | undefined) {
  const n = new Map<string, number>()
  for (const x of liste) {
    const k = cle(x)
    if (k) n.set(k, (n.get(k) ?? 0) + 1)
  }
  return [...n.entries()].map(([nom, valeur]) => ({ nom, valeur })).sort((a, b) => b.valeur - a.valeur)
}

/** Les `n` premières lignes, le reste regroupé sous `autres` (libellé traduit par la page). */
function premiers(lignes: { nom: string; valeur: number }[], n: number) {
  if (lignes.length <= n + 1) return lignes
  return [...lignes.slice(0, n), { nom: 'autres', valeur: lignes.slice(n).reduce((s, l) => s + l.valeur, 0) }]
}

/**
 * Tous les chiffres de la vue d'ensemble, calculés à partir des données sur la
 * période choisie (rien n'est recopié du canevas).
 */
export function useVueEnsemble(periode: Periode) {
  const personnes = usePersonnes()
  const ecoles = useEtablissements({ avecSuspendus: true })
  const autoEcoles = useAutoEcoles({ avecSuspendus: true })
  const experts = useCollection('experts')
  // Les brouillons ne sont pas sur le site : on compte les publications publiées.
  const publications = useCollection('publications').filter((p) => p.statut === 'publiee')
  const formations = useCollection('formations')
  const domainesExpertise = useCollection('domainesExpertise')
  const stats = useCollection('statistiquesJournalieres')
  const sources = useCollection('sourcesVisites')
  const signalements = useContenusDuSite().signalements
  const journal = useCollection('journal')

  const f = fenetre(periode)
  const dansPeriode = (jour: string, debut: string, fin: string) => jour >= debut && jour <= fin
  const inscritsPar = new Map<string, number>()
  for (const p of personnes) inscritsPar.set(p.inscritLe.slice(0, 10), (inscritsPar.get(p.inscritLe.slice(0, 10)) ?? 0) + 1)
  const inscrits = personnes.filter((p) => dansPeriode(p.inscritLe.slice(0, 10), f.debut, f.fin)).length
  const inscritsAvant = personnes.filter((p) => dansPeriode(p.inscritLe.slice(0, 10), f.debutAvant, f.finAvant)).length

  const visitesDe = (debut: string, fin: string) => stats.filter((s) => dansPeriode(s.date, debut, fin)).reduce((t, s) => t + s.visites, 0)
  const visites = visitesDe(f.debut, f.fin)

  const aTraiter = signalements.filter((s) => s.statut === 'a-traiter')
  const domainesDe = new Map(experts.map((e) => [e.id, nomsDesDomaines(domainesExpertise, e.domaines)]))
  // Une formation enregistrée est publiée (pas de brouillon).
  const publiees = formations

  return {
    comptes: {
      total: personnes.length + ecoles.length + autoEcoles.length + experts.length,
      evolution: evolution(inscrits, inscritsAvant),
    },
    etablissements: { ecoles: ecoles.length, autoEcoles: autoEcoles.length },
    publications: { total: publications.length, auteurs: new Set(publications.map((p) => p.auteurId)).size },
    visites: { total: visites, evolution: evolution(visites, visitesDe(f.debutAvant, f.finAvant)) },
    signalements: {
      aTraiter: aTraiter.length,
      // Les signalements du jour : « Il y a 2 h », « Il y a 40 min ».
      aujourdhui: aTraiter.filter((s) => /^il y a \d+ (h|min)/i.test(s.quand)).length,
      liste: aTraiter.slice(0, 4),
    },
    nouveauxComptes: { points: points(periode, (jour) => inscritsPar.get(jour) ?? 0), total: inscrits },
    types: { personnes: personnes.length, ecoles: ecoles.length, autoEcoles: autoEcoles.length, consultants: experts.length },
    regions: compter([...ecoles, ...autoEcoles], (e) => e.region),
    domaines: { lignes: premiers(compter(publiees, (x) => x.domaine), 6), total: publiees.length },
    expertise: { lignes: compter(publications.flatMap((p) => domainesDe.get(p.auteurId) ?? []), (nom) => nom), total: publications.length },
    sources: { lignes: sources.map((s) => ({ nom: s.nom, valeur: Math.round(visites * s.partSite) })), total: visites },
    activite: journal.slice(0, 4),
  }
}
