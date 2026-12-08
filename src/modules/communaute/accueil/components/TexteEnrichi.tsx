import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Bold, Heading2, Italic, Link2, List, ListOrdered, Pilcrow, Quote, type LucideIcon } from 'lucide-react'
import { analyserTexte, lireEditeur, morceaux, remplirEditeur, STYLES_TEXTE } from '@/shared/utils/texteEnrichi'
import { ChampTexte } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/shadcn/popover'
import { cn } from '@/shared/utils/cn'

/** Une ligne : texte, gras, italique, liens (nouvel onglet, `nofollow`). */
function Ligne({ texte }: { texte: string }) {
  return morceaux(texte).map((m, i) =>
    m.genre === 'gras' ? (
      <strong key={i} className="font-bold text-foreground">
        {m.texte}
      </strong>
    ) : m.genre === 'italique' ? (
      <em key={i}>{m.texte}</em>
    ) : m.genre === 'lien' ? (
      <a key={i} href={m.adresse} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-primary underline underline-offset-4 hover:no-underline">
        {m.texte}
      </a>
    ) : (
      m.texte
    ),
  )
}

/** Un texte enrichi affiché (page d'une publication) : intertitres, paragraphes, listes, citations. */
export function TexteEnrichi({ texte, className }: { texte: string; className?: string }) {
  return (
    <div className={cn(STYLES_TEXTE, className)}>
      {analyserTexte(texte).map((b, i) =>
        b.genre === 'intertitre' ? (
          <h2 key={i}>
            <Ligne texte={b.texte} />
          </h2>
        ) : b.genre === 'citation' ? (
          <blockquote key={i} className="whitespace-pre-line">
            <Ligne texte={b.texte} />
          </blockquote>
        ) : b.genre === 'liste' ? (
          b.ordonnee ? (
            <ol key={i}>
              {b.elements.map((e, k) => (
                <li key={k}>
                  <Ligne texte={e} />
                </li>
              ))}
            </ol>
          ) : (
            <ul key={i}>
              {b.elements.map((e, k) => (
                <li key={k}>
                  <Ligne texte={e} />
                </li>
              ))}
            </ul>
          )
        ) : (
          <p key={i} className="whitespace-pre-line">
            <Ligne texte={b.texte} />
          </p>
        ),
      )}
    </div>
  )
}

type Commande = 'paragraphe' | 'intertitre' | 'gras' | 'italique' | 'puces' | 'numeros' | 'citation'
const OUTILS: { cle: Commande; icone: LucideIcon; groupe: number }[] = [
  { cle: 'paragraphe', icone: Pilcrow, groupe: 0 },
  { cle: 'intertitre', icone: Heading2, groupe: 0 },
  { cle: 'gras', icone: Bold, groupe: 1 },
  { cle: 'italique', icone: Italic, groupe: 1 },
  { cle: 'puces', icone: List, groupe: 2 },
  { cle: 'numeros', icone: ListOrdered, groupe: 2 },
  { cle: 'citation', icone: Quote, groupe: 3 },
]

/** L'état de la sélection : les mises en forme actives (boutons allumés). */
function etatSelection(): Set<Commande> {
  const actifs = new Set<Commande>()
  const bloc = String(document.queryCommandValue('formatBlock')).toLowerCase()
  if (bloc === 'h2') actifs.add('intertitre')
  else if (bloc === 'blockquote') actifs.add('citation')
  else actifs.add('paragraphe')
  if (document.queryCommandState('bold')) actifs.add('gras')
  if (document.queryCommandState('italic')) actifs.add('italique')
  if (document.queryCommandState('insertUnorderedList')) actifs.add('puces')
  if (document.queryCommandState('insertOrderedList')) actifs.add('numeros')
  return actifs
}

/**
 * L'éditeur de texte enrichi (comme celui d'un blog) : on écrit et l'on voit
 * tout de suite la mise en forme ; barre d'outils (paragraphe, intertitre,
 * gras, italique, listes, citation, lien) collée en haut pendant qu'on écrit.
 * Le texte est rendu en Markdown léger (`onChange`).
 */
export function EditeurRiche({ id, valeur, onChange, placeholder, invalide, barre, hauteur = 'min-h-[42vh]' }: { id: string; valeur: string; onChange: (texte: string) => void; placeholder: string; invalide?: boolean; barre?: ReactNode; /** La hauteur de départ de la zone d'écriture. */ hauteur?: string }) {
  const { t } = useTranslation('accueil', { keyPrefix: 'publier.outils' })
  const zone = useRef<HTMLDivElement>(null)
  const [actifs, setActifs] = useState<Set<Commande>>(new Set(['paragraphe']))
  const [vide, setVide] = useState(!valeur.trim())
  const [lien, setLien] = useState('')
  const [ouvertLien, setOuvertLien] = useState(false)
  // Le contenu de départ, une seule fois (ensuite l'éditeur garde sa propre saisie).
  useEffect(() => {
    if (zone.current) remplirEditeur(zone.current, valeur)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une fois, à l'ouverture
  }, [])
  useEffect(() => {
    const suivre = () => zone.current?.contains(document.getSelection()?.anchorNode ?? null) && setActifs(etatSelection())
    document.addEventListener('selectionchange', suivre)
    return () => document.removeEventListener('selectionchange', suivre)
  }, [])
  const changer = () => {
    if (!zone.current) return
    const texte = lireEditeur(zone.current)
    setVide(!texte.trim())
    onChange(texte)
  }
  const appliquer = (c: Commande) => {
    zone.current?.focus()
    if (c === 'gras') document.execCommand('bold')
    else if (c === 'italique') document.execCommand('italic')
    else if (c === 'puces') document.execCommand('insertUnorderedList')
    else if (c === 'numeros') document.execCommand('insertOrderedList')
    else document.execCommand('formatBlock', false, c === 'intertitre' ? 'h2' : c === 'citation' ? 'blockquote' : 'p')
    setActifs(etatSelection())
    changer()
  }
  const ajouterLien = () => {
    const adresse = /^https?:\/\//.test(lien) ? lien : `https://${lien}`
    zone.current?.focus()
    document.execCommand('createLink', false, adresse)
    setLien('')
    setOuvertLien(false)
    changer()
  }
  return (
    <div className="flex flex-col">
      <div role="toolbar" aria-label={t('barre')} className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-0.5 border-b border-border bg-card/95 px-1 py-1.5 backdrop-blur">
        {OUTILS.map((o, i) => (
          <span key={o.cle} className="contents">
            {i > 0 && OUTILS[i - 1]!.groupe !== o.groupe && <span aria-hidden className="mx-1 h-6 w-px bg-border" />}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t(o.cle)}
              title={t(o.cle)}
              aria-pressed={actifs.has(o.cle)}
              onMouseDown={(ev) => ev.preventDefault()}
              onClick={() => appliquer(o.cle)}
              className={cn('size-9 rounded-md', actifs.has(o.cle) && 'bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary')}
            >
              <o.icone className="size-[18px]" aria-hidden />
            </Button>
          </span>
        ))}
        <span aria-hidden className="mx-1 h-6 w-px bg-border" />
        <Popover open={ouvertLien} onOpenChange={setOuvertLien}>
          <PopoverTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t('lien')} title={t('lien')} onMouseDown={(ev) => ev.preventDefault()} className="size-9 rounded-md">
              <Link2 className="size-[18px]" aria-hidden />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="flex w-80 flex-col gap-2 p-3" onOpenAutoFocus={(ev) => ev.preventDefault()}>
            <b className="text-sm">{t('lienTitre')}</b>
            <ChampTexte value={lien} onChange={(ev) => setLien(ev.target.value)} placeholder="https://" aria-label={t('lien')} />
            <span className="text-xs text-muted-foreground">{t('lienAide')}</span>
            <Button type="button" size="sm" className="self-end" disabled={!lien.trim()} onClick={ajouterLien}>
              {t('lienAjouter')}
            </Button>
          </PopoverContent>
        </Popover>
        {barre && <span className="ml-auto">{barre}</span>}
      </div>
      <div className="relative">
        {vide && (
          <p aria-hidden className="pointer-events-none absolute top-4 left-0 text-base leading-relaxed text-muted-foreground">
            {placeholder}
          </p>
        )}
        <div
          ref={zone}
          id={id}
          role="textbox"
          aria-multiline
          aria-label={placeholder}
          aria-invalid={invalide || undefined}
          contentEditable
          suppressContentEditableWarning
          onInput={changer}
          onBlur={changer}
          className={cn(STYLES_TEXTE, hauteur, 'py-4 outline-none')}
        />
      </div>
    </div>
  )
}
