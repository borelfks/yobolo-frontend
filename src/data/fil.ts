import type { Publication } from '@/shared/types'
import { consultantVisible } from '@/shared/utils/consultation'
import { contient } from '@/shared/utils/publications'
import { data, declarerLectureParPages } from './index'

/*
 * Le fil de l'accueil, lu PAR PAGES (décision du 2026-12-14) : le serveur
 * n'envoie que la tranche demandée, jamais toutes les publications ; la suite
 * vient au défilement. C'est ce que fera yibolo-backend :
 *   GET /publications?tri=&domaines=&sujets=&experts=&recherche=&enregistreesPar=&debut=&taille=
 *   → { publications, total, suivante } (suivante : le `debut` de la page d'après, ou null).
 * En attendant, cette fonction le calcule sur les fausses données, avec les
 * mêmes règles que le site (publiées, pas masquées, d'un expert vérifié et non suspendu).
 */

/** Ce que l'écran demande au serveur. */
export type FiltresFil = {
  tri: 'recentes' | 'commentees'
  domaines: string[]
  sujets: string[]
  experts: string[]
  recherche: string
  /** « Enregistrées » : seulement celles que ce compte a mises de côté. */
  enregistreesPar?: string
}

/** Une page du fil, telle que le serveur la renvoie. */
export type PageDuFil = { publications: Publication[]; total: number; suivante: number | null }

/** Le nombre de publications d'une page. */
export const TAILLE_PAGE_FIL = 10

/** Les tables dont dépend le fil : une écriture dans l'une d'elles le fait relire. */
export const CLE_FIL = ['fil'] as const
declarerLectureParPages(CLE_FIL, ['publications', 'experts', 'commentaires', 'moderations', 'statutsComptes', 'enregistrements'])

/** Le temps d'un appel au serveur, simulé à la première demande d'une page suivante (pour voir son chargement). */
const LATENCE = 450
const dejaServies = new Set<string>()
const attendre = (ms: number) => new Promise((resoudre) => setTimeout(resoudre, ms))

/** Une date absente passe en tête du fil. */
const instant = (date: string) => (date ? new Date(date).getTime() : Number.MAX_SAFE_INTEGER)

/** La page du fil qui commence à `debut` (0 : la première). */
export async function lirePageDuFil(f: FiltresFil, debut: number, taille = TAILLE_PAGE_FIL): Promise<PageDuFil> {
  const cle = JSON.stringify([f, debut, taille])
  if (debut > 0 && !dejaServies.has(cle)) {
    await attendre(LATENCE)
    dejaServies.add(cle)
  }
  const [publications, experts, commentaires, moderations, statuts, enregistrements] = await Promise.all([
    data.list('publications'),
    data.list('experts'),
    data.list('commentaires'),
    data.list('moderations'),
    data.list('statutsComptes'),
    data.list('enregistrements'),
  ])
  const masques = new Set(moderations.map((m) => m.id))
  const suspendus = new Set(statuts.filter((s) => s.statut === 'Suspendu').map((s) => s.id))
  const auteurs = new Map(experts.filter((e) => consultantVisible(e) && !suspendus.has(e.id)).map((e) => [e.id, e.nom]))
  const mises = new Set(enregistrements.filter((e) => e.compteId === f.enregistreesPar).map((e) => e.publicationId))
  const nombreDeCommentaires = (p: Publication) => p.commentaires + commentaires.filter((c) => c.publicationId === p.id && !c.supprime && !masques.has(`commentaires:${c.id}`)).length

  const liste = publications
    .filter(
      (p) =>
        p.statut === 'publiee' &&
        !masques.has(`publications:${p.id}`) &&
        p.auteurType === 'expert' &&
        auteurs.has(p.auteurId) &&
        (f.enregistreesPar === undefined || mises.has(p.id)) &&
        (f.domaines.length === 0 || p.domaines.some((d) => f.domaines.includes(d))) &&
        (f.sujets.length === 0 || p.sujets.some((s) => f.sujets.includes(s))) &&
        (f.experts.length === 0 || f.experts.includes(p.auteurId)) &&
        contient(p, f.recherche, auteurs.get(p.auteurId)),
    )
    .toSorted((a, b) => (f.tri === 'commentees' ? nombreDeCommentaires(b) - nombreDeCommentaires(a) : 0) || instant(b.publieeLe) - instant(a.publieeLe))

  const fin = debut + taille
  return { publications: liste.slice(debut, fin), total: liste.length, suivante: fin < liste.length ? fin : null }
}
