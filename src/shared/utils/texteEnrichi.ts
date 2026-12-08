/*
 * Le texte enrichi d'une publication (décision du 2026-12-08) : il est gardé
 * en Markdown léger (« ## » intertitre, « **gras** », « *italique* », listes,
 * « > » citation, liens [texte](https://…)) et jamais en HTML ; l'éditeur
 * (visuel) le lit et l'écrit, l'affichage le transforme en éléments React.
 */

export type BlocTexte = { genre: 'paragraphe' | 'intertitre' | 'citation'; texte: string } | { genre: 'liste'; ordonnee: boolean; elements: string[] }

/** Les blocs d'un texte : séparés par une ligne vide ; une liste ou une citation par leurs marques. */
export function analyserTexte(texte: string): BlocTexte[] {
  const blocs: BlocTexte[] = []
  for (const brut of texte.replace(/\r/g, '').split(/\n{2,}/)) {
    const bloc = brut.trim()
    if (!bloc) continue
    const lignes = bloc.split('\n')
    if (bloc.startsWith('## ')) blocs.push({ genre: 'intertitre', texte: bloc.slice(3).trim() })
    else if (lignes.every((l) => l.startsWith('> ') || l === '>')) blocs.push({ genre: 'citation', texte: lignes.map((l) => l.replace(/^>\s?/, '')).join('\n') })
    else if (lignes.every((l) => /^[-*] /.test(l))) blocs.push({ genre: 'liste', ordonnee: false, elements: lignes.map((l) => l.slice(2).trim()) })
    else if (lignes.every((l) => /^\d+\. /.test(l))) blocs.push({ genre: 'liste', ordonnee: true, elements: lignes.map((l) => l.replace(/^\d+\.\s/, '').trim()) })
    else blocs.push({ genre: 'paragraphe', texte: bloc })
  }
  return blocs
}

/** Les morceaux d'une ligne : texte, gras, italique, lien. */
export type MorceauTexte = { genre: 'texte' | 'gras' | 'italique'; texte: string } | { genre: 'lien'; texte: string; adresse: string }
const EN_LIGNE = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g
export function morceaux(ligne: string): MorceauTexte[] {
  return ligne
    .split(EN_LIGNE)
    .filter(Boolean)
    .map((m) => {
      if (m.startsWith('**') && m.endsWith('**') && m.length > 4) return { genre: 'gras', texte: m.slice(2, -2) }
      if (m.startsWith('*') && m.endsWith('*') && m.length > 2) return { genre: 'italique', texte: m.slice(1, -1) }
      const lien = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(m)
      if (lien) return { genre: 'lien', texte: lien[1]!, adresse: lien[2]! }
      return { genre: 'texte', texte: m }
    })
}

/** Le texte sans ses marques (extrait du fil, recherche, compteur de mots). */
export const texteBrut = (texte: string) =>
  analyserTexte(texte)
    .map((b) => (b.genre === 'liste' ? b.elements.join('\n') : b.texte))
    .join('\n')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')

/** Le nombre de mots et la durée de lecture (200 mots par minute). */
export function longueur(texte: string) {
  const mots = texteBrut(texte).split(/\s+/).filter(Boolean).length
  return { mots, minutes: Math.max(1, Math.round(mots / 200)) }
}

/* --- L'éditeur visuel : du Markdown aux nœuds de la page, et retour ------------------- */

/** Une ligne en nœuds (texte, <strong>, <em>, <a>), sans jamais injecter de HTML. */
function ligneEnNoeuds(doc: Document, ligne: string): Node[] {
  return morceaux(ligne).map((m) => {
    if (m.genre === 'texte') return doc.createTextNode(m.texte)
    const el = doc.createElement(m.genre === 'gras' ? 'strong' : m.genre === 'italique' ? 'em' : 'a')
    el.textContent = m.texte
    if (m.genre === 'lien') el.setAttribute('href', m.adresse)
    return el
  })
}

/** Remplit l'éditeur à partir du Markdown. */
export function remplirEditeur(racine: HTMLElement, texte: string) {
  const doc = racine.ownerDocument
  racine.replaceChildren()
  for (const b of analyserTexte(texte)) {
    if (b.genre === 'liste') {
      const liste = doc.createElement(b.ordonnee ? 'ol' : 'ul')
      for (const e of b.elements) {
        const li = doc.createElement('li')
        li.append(...ligneEnNoeuds(doc, e))
        liste.append(li)
      }
      racine.append(liste)
      continue
    }
    const el = doc.createElement(b.genre === 'intertitre' ? 'h2' : b.genre === 'citation' ? 'blockquote' : 'p')
    b.texte.split('\n').forEach((l, i) => {
      if (i) el.append(doc.createElement('br'))
      el.append(...ligneEnNoeuds(doc, l))
    })
    racine.append(el)
  }
  // Un paragraphe vide (avec son saut de ligne) : le curseur y entre, le texte tapé n'est jamais nu dans l'éditeur.
  if (!racine.firstChild) racine.append(doc.createElement('p'))
  const premier = racine.firstChild
  if (premier instanceof HTMLElement && premier.tagName === 'P' && !premier.firstChild) premier.append(doc.createElement('br'))
}

/** Le contenu d'un nœud en ligne Markdown. */
function enLigne(n: Node): string {
  if (n.nodeType === Node.TEXT_NODE) return (n.textContent ?? '').replace(/ /g, ' ')
  if (!(n instanceof HTMLElement)) return ''
  const dedans = [...n.childNodes].map(enLigne).join('')
  const tag = n.tagName
  if (tag === 'BR') return '\n'
  if (!dedans.trim()) return dedans
  if (tag === 'B' || tag === 'STRONG') return `**${dedans.trim()}**`
  if (tag === 'I' || tag === 'EM') return `*${dedans.trim()}*`
  if (tag === 'A') return `[${dedans.trim()}](${n.getAttribute('href') ?? ''})`
  if (tag === 'DIV' || tag === 'P') return `${dedans}\n`
  return dedans
}

/** Les éléments de bloc de l'éditeur (le navigateur peut en ranger un dans un autre : une liste dans un paragraphe). */
const BLOCS = new Set(['P', 'DIV', 'H2', 'H3', 'BLOCKQUOTE', 'UL', 'OL'])

/** Les blocs Markdown d'une suite de nœuds, en descendant dans un paragraphe qui contient d'autres blocs. */
function lireBlocs(noeuds: Node[], blocs: string[]) {
  let ligne = ''
  const vider = () => {
    const t = ligne.replace(/\n+$/, '').trim()
    if (t) blocs.push(t)
    ligne = ''
  }
  for (const n of noeuds) {
    if (!(n instanceof HTMLElement) || !BLOCS.has(n.tagName)) {
      ligne += enLigne(n)
      continue
    }
    vider()
    if ((n.tagName === 'P' || n.tagName === 'DIV') && [...n.children].some((c) => BLOCS.has(c.tagName))) {
      lireBlocs([...n.childNodes], blocs)
      continue
    }
    if (n.tagName === 'UL' || n.tagName === 'OL') {
      const items = [...n.querySelectorAll(':scope > li')].map((li, i) => `${n.tagName === 'OL' ? `${i + 1}.` : '-'} ${[...li.childNodes].map(enLigne).join('').trim()}`)
      if (items.length) blocs.push(items.join('\n'))
      continue
    }
    const texte = [...n.childNodes].map(enLigne).join('').replace(/\n+$/, '').trim()
    if (!texte) continue
    if (n.tagName === 'H2' || n.tagName === 'H3') blocs.push(`## ${texte.replace(/\n/g, ' ')}`)
    else if (n.tagName === 'BLOCKQUOTE') blocs.push(texte.split('\n').map((l) => `> ${l}`).join('\n'))
    else blocs.push(texte)
  }
  vider()
}

/** Le contenu de l'éditeur en Markdown. */
export function lireEditeur(racine: HTMLElement): string {
  const blocs: string[] = []
  lireBlocs([...racine.childNodes], blocs)
  return blocs.join('\n\n')
}


/** Les styles d'un texte enrichi, communs à l'affichage et à l'éditeur. */
export const STYLES_TEXTE =
  'block [&>*+*]:mt-4 text-base leading-relaxed text-foreground-soft [overflow-wrap:anywhere] [&_h2]:mt-2 [&_h2]:text-xl [&_h2]:leading-snug [&_h2]:font-extrabold [&_h2]:text-foreground [&_blockquote]:border-l-4 [&_blockquote]:border-primary-tint [&_blockquote]:pl-4 [&_blockquote]:italic [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6 [&_li]:pl-1 [&_li]:mt-1.5 [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_strong]:font-bold [&_strong]:text-foreground'
