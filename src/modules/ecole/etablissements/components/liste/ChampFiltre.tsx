import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, ChevronDown, Search, type LucideIcon } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/shadcn/command'
import { Input } from '@/shared/shadcn/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/shadcn/popover'
import { cn } from '@/shared/utils/cn'
import { filtreStrict, motCleTrouve, valeurCherchee, type MotCle } from '@/shared/utils/recherche'
import { num } from '@/shared/utils/format'

/** Une option d'un filtre : sa valeur (dans l'adresse), son libellé, s'il est connu le nombre d'écoles, et son icône (une filière). */
export type OptionFiltre = { valeur: string; libelle: string; nombre?: number; icone?: LucideIcon; pastille?: string; /** D'autres mots qui trouvent l'option dans la recherche (les spécialités et options d'une filière). */ motsCles?: MotCle[] }
/** Un groupe d'options (« Régions », « Villes »…) ; sans titre pour une liste simple. */
export type GroupeFiltre = { titre?: string; options: OptionFiltre[] }

/**
 * Un champ de filtre des listes de l'École (maquette, pages 4 et 18 à 20) :
 * l'icône, le libellé en gras et, dessous, le choix fait ou « Toutes » ; il
 * ouvre la liste (avec une recherche si elle est longue), le nombre d'écoles
 * à droite de chaque option. Un seul choix ; « Toutes » l'efface.
 */
export function ChampFiltre({
  icone: Icone,
  libelle,
  tous,
  aide,
  valeur,
  groupes,
  recherche,
  onChange,
  className,
  compact,
  resume,
}: {
  icone: LucideIcon
  libelle: string
  /** L'option qui efface le choix (« Toutes », « Partout »…). */
  tous: string
  /** Ce qui s'écrit sous le libellé quand rien n'est choisi (sinon `tous`). */
  aide?: string
  valeur: string
  groupes: GroupeFiltre[]
  /** Le texte du champ de recherche de la liste ; sans lui, pas de recherche. */
  recherche?: string
  onChange: (valeur: string) => void
  className?: string
  /** Deux par ligne sur téléphone : l'icône s'efface pour laisser la place au libellé. */
  compact?: boolean
  /** Ce qui s'écrit sous le libellé quand plusieurs choix sont faits ailleurs (« BTS, Licence »). */
  resume?: string
}) {
  const { t } = useTranslation('schools')
  const [ouvert, setOuvert] = useState(false)
  const [texte, setTexte] = useState('')
  const trouvee = groupes.flatMap((g) => g.options).find((o) => o.valeur === valeur)
  const choisie = resume ? { valeur, libelle: resume } : trouvee
  const choisir = (v: string) => {
    onChange(v)
    setOuvert(false)
  }
  return (
    <Popover open={ouvert} onOpenChange={setOuvert}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" aria-label={`${libelle} : ${choisie?.libelle ?? tous}`} className={cn('h-12 w-full min-w-0 justify-between gap-1.5 rounded-sm border-input bg-card px-3 hover:border-foreground hover:bg-card', className)}>
          <span className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
            <Icone className={cn('size-5 shrink-0 text-muted-foreground', compact && 'max-sm:hidden')} aria-hidden />
            <span className="flex min-w-0 flex-col leading-tight">
              <b className="truncate text-sm font-bold text-foreground">{libelle}</b>
              <span className={cn('truncate text-meta', choisie ? 'font-semibold text-foreground' : 'font-normal text-muted-foreground')}>{choisie?.libelle ?? aide ?? tous}</span>
            </span>
          </span>
          <ChevronDown className="size-[18px] text-muted-foreground" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        {/* Une recherche stricte (sans accents), qui trouve aussi une option par ses mots-clés. */}
        <Command filter={filtreStrict}>
          {recherche && <CommandInput placeholder={recherche} value={texte} onValueChange={setTexte} />}
          <CommandList>
            <CommandEmpty>{t('ui.filtre.aucun')}</CommandEmpty>
            <CommandItem value={tous} onSelect={() => choisir('')} className={cn('justify-between', !choisie && 'font-bold')}>
              {tous}
              {!choisie && <Check className="size-4 text-primary" aria-hidden />}
            </CommandItem>
            {groupes.map(
              (g, i) =>
                g.options.length > 0 && (
                  <CommandGroup key={g.titre ?? i} heading={g.titre}>
                    {g.options.map((o) => (
                      <CommandItem key={o.valeur} value={valeurCherchee(o.libelle, o.valeur, o.motsCles)} onSelect={() => choisir(o.valeur)} className={cn('justify-between gap-2', o.valeur === valeur && 'font-bold')}>
                        <span className="flex min-w-0 items-center gap-2">
                          {o.icone && (
                            <span className={cn('grid size-7 shrink-0 place-items-center rounded-md', o.pastille)}>
                              <o.icone className="size-4" aria-hidden />
                            </span>
                          )}
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate">{o.libelle}</span>
                            {motCleTrouve(o.libelle, o.motsCles, texte) && <span className="truncate text-xs font-normal text-muted-foreground">{motCleTrouve(o.libelle, o.motsCles, texte)}</span>}
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          {o.nombre !== undefined && <span className="text-meta font-normal text-muted-foreground">{num(o.nombre)}</span>}
                          {o.valeur === valeur && <Check className="size-4 text-primary" aria-hidden />}
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ),
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/** Un filtre de la barre : son libellé, son icône, ses options et le choix courant. */
export type FiltreBarre = { cle: string; icone: LucideIcon; libelle: string; tous: string; aide?: string; valeur: string; groupes: GroupeFiltre[]; recherche?: string; resume?: string }

/**
 * La barre de filtres des listes IPES, CFP, Centres linguistiques, Autres et
 * Auto-écoles (maquette, pages 18 à 20, dans le style de l'application) : le
 * texte et « Rechercher » sur une ligne, puis les filtres côte à côte (deux
 * par ligne sur téléphone) et « Tout effacer » quand un filtre est actif.
 * Le texte s'applique à « Rechercher » ; les filtres, tout de suite.
 */
export function BarreFiltres({
  texte,
  placeholder,
  filtres,
  onTexte,
  onFiltre,
  onEffacer,
  actifs,
}: {
  texte: string
  placeholder: string
  filtres: FiltreBarre[]
  onTexte: (v: string) => void
  onFiltre: (cle: string, valeur: string) => void
  onEffacer: () => void
  actifs: boolean
}) {
  const { t } = useTranslation('schools')
  const [saisie, setSaisie] = useState(texte)
  const [texteLu, setTexteLu] = useState(texte)
  // La recherche a changé ailleurs (« Tout effacer », retour arrière) : le champ suit.
  if (texte !== texteLu) {
    setTexteLu(texte)
    if (texte !== saisie) setSaisie(texte)
  }
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        onTexte(saisie.trim())
      }}
      className="flex flex-col gap-2.5 px-4"
    >
      <div className="flex gap-2.5 max-sm:flex-col">
        <label className="flex h-12 min-w-0 shrink-0 items-center gap-2.5 rounded-sm border sm:flex-1 border-input bg-card px-3.5 text-muted-foreground focus-within:border-ring focus-within:outline-2 focus-within:outline-ring">
          <Search className="size-5 shrink-0" strokeWidth={2.2} aria-hidden />
          <Input type="search" value={saisie} onChange={(e) => setSaisie(e.target.value)} aria-label={placeholder} placeholder={placeholder} className="h-auto border-0 bg-transparent px-0 focus-visible:outline-none" />
        </label>
        <Button type="submit" size="lg" className="h-12 max-sm:hidden">
          <Search className="size-[18px]" strokeWidth={2.4} aria-hidden />
          {t('liste.rechercher')}
        </Button>
      </div>
      <div className={cn('grid grid-cols-2 gap-2.5', filtres.length === 4 ? 'sm:grid-cols-4' : filtres.length > 3 ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-3')}>
        {filtres.map((f, i) => (
          <ChampFiltre key={f.cle} compact icone={f.icone} libelle={f.libelle} tous={f.tous} aide={f.aide} valeur={f.valeur} groupes={f.groupes} recherche={f.recherche} resume={f.resume} onChange={(v) => onFiltre(f.cle, v)} className={cn(filtres.length % 2 === 1 && i === filtres.length - 1 && 'max-sm:col-span-2')} />
        ))}
      </div>
      <div className={cn('flex items-center gap-2.5 sm:justify-end', !actifs && 'sm:hidden')}>
        <Button type="submit" size="lg" className="h-12 flex-1 sm:hidden">
          <Search className="size-[18px]" strokeWidth={2.4} aria-hidden />
          {t('liste.rechercher')}
        </Button>
        {actifs && (
          <Button type="button" variant="link" className="flex-none px-1.5" onClick={onEffacer}>
            {t('ui.toutEffacer')}
          </Button>
        )}
      </div>
    </form>
  )
}
