import { load, save } from '@/shared/utils/storage'

/*
 * La logique du chat de la bulle d'aide : reconnaître une question parmi les
 * questions fréquentes de l'aide, reconnaître une salutation, savoir à quelle
 * conversation écrire (compte connecté ou navigateur d'un visiteur).
 */

/** Une question fréquente, avec ses textes dans la langue de l'écran. */
export type QuestionFaq = { id: string; question: string; reponse: string }

/** Les petits mots qui ne disent rien de la question (français et anglais). */
const MOTS_VIDES = new Set(
  'les des une un le la de du et ou en au aux pour par sur dans avec sans est sont que qui quoi quel quelle quels quelles comment pourquoi faire fait mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs je tu il elle on nous vous ils elles ce cet cette ces pas plus tres bien peut peux puis dois doit avoir etre ete a y the and for with how what why can my your our their this that these those are was were has have does did not'.split(' '),
)

/** Un texte sans accents ni majuscules. */
export const simplifier = (texte: string) => texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Des mots de tous les jours ramenés à ceux de l'aide (« note » → « avis », « prix » → « tarif »). */
const SYNONYMES: Record<string, string> = {
  note: 'avis', noter: 'avis', commentaire: 'avis', commenter: 'avis', evaluer: 'avis', evaluation: 'avis', review: 'avis', laisser: 'donner', mettre: 'donner',
  prix: 'tarif', cout: 'tarif', couter: 'tarif', combien: 'tarif', payer: 'tarif', paiement: 'tarif', frai: 'tarif', argent: 'tarif', fee: 'tarif', price: 'tarif', cost: 'tarif', much: 'tarif',
  mdp: 'passe', password: 'passe', oublier: 'oublie', perdu: 'oublie', retrouve: 'oublie',
  reconnu: 'verifie', reconnue: 'verifie', officiel: 'verifie', officielle: 'verifie', agree: 'verifie', serieux: 'verifie', verified: 'verifie',
  chercher: 'trouver', recherche: 'trouver', rechercher: 'trouver', find: 'trouver', cursu: 'formation', filiere: 'formation', diplome: 'formation',
  appeler: 'contacter', joindre: 'contacter', telephoner: 'contacter', ecrire: 'contacter', contact: 'contacter',
  sauvegarder: 'favori', garder: 'favori', enregistrer: 'favori', enregistre: 'favori', favourite: 'favori',
  inscrire: 'creer', inscription: 'creer', ouvrir: 'creer', create: 'creer', effacer: 'supprimer', fermer: 'supprimer', delete: 'supprimer',
  permi: 'auto', conduite: 'auto', conduire: 'auto', driving: 'auto', licence: 'auto', license: 'auto',
}

/** Les mots qui comptent d'un texte, au singulier, ramenés à ceux de l'aide (« formations » → « formation », « note » → « avis »). */
function mots(texte: string) {
  return simplifier(texte)
    .split(/[^a-z0-9]+/)
    .filter((m) => m.length >= 3 && !MOTS_VIDES.has(m))
    .map((m) => (m.length > 4 && m.endsWith('s') ? m.slice(0, -1) : m))
    .map((m) => SYNONYMES[m] ?? m)
}

/**
 * La question fréquente qui répond le mieux. Chaque mot de la question posée
 * pèse d'autant plus qu'il est rare dans l'aide (« école », présent partout,
 * ne suffit pas) ; trouvé dans la question fréquente, il compte double. Il
 * faut au moins un mot commun avec la question fréquente et un score
 * suffisant ; sinon, `null` (l'équipe répondra).
 */
export function meilleureReponse(texte: string, faq: QuestionFaq[]): QuestionFaq | null {
  const cherches = [...new Set(mots(texte))]
  if (cherches.length === 0) return null
  const fiches = faq.map((q) => ({ q, question: new Set(mots(q.question)), tout: new Set([...mots(q.question), ...mots(q.reponse)]) }))
  const rarete = (m: string) => Math.log(1 + faq.length / Math.max(1, fiches.filter((f) => f.tout.has(m)).length))
  let meilleure: { q: QuestionFaq; score: number } | null = null
  for (const f of fiches) {
    const communs = cherches.filter((m) => f.question.has(m))
    const score = communs.reduce((s, m) => s + 2 * rarete(m), 0) + cherches.filter((m) => !f.question.has(m) && f.tout.has(m)).reduce((s, m) => s + rarete(m), 0)
    // À égalité, la question fréquente la plus courte (la plus proche de ce qui est demandé).
    const proximite = communs.length / Math.max(1, f.question.size)
    if (communs.length > 0 && score >= 3 && (!meilleure || score + proximite > meilleure.score)) meilleure = { q: f.q, score: score + proximite }
  }
  return meilleure?.q ?? null
}

/** Vrai si le message n'est qu'une salutation (« Bonjour », « Salut ! », « Hello »). */
export function estSalutation(texte: string) {
  const reste = simplifier(texte).replace(/[^a-z ]/g, ' ').trim().split(/\s+/)
  const salutations = new Set(['bonjour', 'bonsoir', 'salut', 'coucou', 'hello', 'hi', 'hey', 'merci', 'thanks', 'thank', 'you', 'yibolo'])
  return reste.length > 0 && reste.length <= 3 && reste.every((m) => salutations.has(m))
}

/** L'identifiant de ce navigateur pour un visiteur non connecté (gardé dans le navigateur). */
function idVisiteur() {
  const garde = load<string>('aide-visiteur', '')
  if (garde) return garde
  const nouveau = Math.random().toString(36).slice(2, 10)
  save('aide-visiteur', nouveau)
  return nouveau
}

/** La conversation à afficher : celle du compte connecté, sinon celle de ce navigateur. */
export const conversationDe = (compteId: string | undefined) => (compteId ? `compte:${compteId}` : `visiteur:${idVisiteur()}`)
