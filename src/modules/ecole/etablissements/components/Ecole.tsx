import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, ChevronLeft, ChevronRight, GraduationCap, MapPin, Search } from 'lucide-react'
import { EmptyState } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/shadcn/command'
import { Input } from '@/shared/shadcn/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/shadcn/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'
import { toggleVariants } from '@/shared/shadcn/variants'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'
import { VignetteEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { GENRES_ECOLE, lireLieu, type EcoleResumee, type GenreEcole, type Lieu, type LieuxEcoles } from '@/modules/ecole/etablissements/schoolListing'

/** Valeur de « Tous les types » dans la liste (une valeur vide n'est pas permise). */
const TOUS = '*'

/** Le libellé d'un lieu dans la langue des données (« Bastos, Yaoundé »). */
function nomDuLieu(l: Lieu) {
  return l.nature === 'r' ? l.region : l.nature === 'v' ? l.ville : `${l.quartier}, ${l.ville}`
}

/** « Localisation » : une région, une ville ou un quartier, dans une liste avec recherche (même forme que les autres listes). */
function ChampLieu({ valeur, lieux, onChange }: { valeur: string; lieux: LieuxEcoles; onChange: (v: string) => void }) {
  const { t } = useTranslation('schools')
  const [ouvert, setOuvert] = useState(false)
  const lieu = lireLieu(valeur)
  const choisir = (v: string) => {
    onChange(v)
    setOuvert(false)
  }
  const groupes: { cle: 'regions' | 'villes' | 'quartiers'; liste: LieuxEcoles['regions'] }[] = [
    { cle: 'regions', liste: lieux.regions },
    { cle: 'villes', liste: lieux.villes },
    { cle: 'quartiers', liste: lieux.quartiers },
  ]
  return (
    <Popover open={ouvert} onOpenChange={setOuvert}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={`${t('ecole.listes.lieu')} : ${lieu ? nomDuLieu(lieu) : t('ecole.partout')}`}
          className="h-11 min-w-0 flex-[1_1_100%] justify-between rounded-sm border-input bg-card px-3 text-ui font-medium text-foreground hover:border-input hover:bg-card hover:text-foreground sm:flex-[1_1_0]"
        >
          <span className="flex min-w-0 items-center gap-2">
            <MapPin className="size-[18px] text-muted-foreground" aria-hidden />
            <span className={cn('truncate', !lieu && 'font-normal text-subtle-foreground')}>{lieu ? nomDuLieu(lieu) : t('ecole.localisationAide')}</span>
          </span>
          <ChevronDown className="size-[18px] text-muted-foreground" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-72 p-0">
        <Command>
          <CommandInput placeholder={t('ecole.chercherLieu')} />
          <CommandList>
            <CommandEmpty>{t('ecole.aucunLieu')}</CommandEmpty>
            <CommandItem value={t('ecole.partout')} onSelect={() => choisir('')}>
              {t('ecole.partout')}
            </CommandItem>
            {groupes.map(
              (g) =>
                g.liste.length > 0 && (
                  <CommandGroup key={g.cle} heading={t(`ecole.groupesLieux.${g.cle}`)}>
                    {g.liste.map((l) => (
                      <CommandItem key={l.valeur} value={`${nomDuLieu(l.lieu)} ${l.valeur}`} data-checked={l.valeur === valeur} onSelect={() => choisir(l.valeur)} className="justify-between data-[checked=true]:font-bold">
                        <span className="truncate">{nomDuLieu(l.lieu)}</span>
                        <span className="text-meta text-muted-foreground">{num(l.nombre)}</span>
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

/** Les choix de la recherche de la page École (tous dans l'adresse). */
export type ChoixEcole = { q: string; lieu: string; type: GenreEcole | '' }

/**
 * La recherche de la page École : « Que cherchez-vous ? », le texte
 * (formation, métier, établissement), la localisation (région, ville,
 * quartier) et le type d'école (demande du client du 2026-12-19, d'après la
 * maquette), « Rechercher », puis les recherches fréquentes. Le texte filtre
 * en direct ; les listes aussi.
 */
export function RechercheEcole({ choix, lieux, frequentes, onChange }: { choix: ChoixEcole; lieux: LieuxEcoles; frequentes: { libelle: string; valeur: string }[]; onChange: (cle: keyof ChoixEcole, valeur: string) => void }) {
  const { t } = useTranslation('schools')
  const [texte, setTexte] = useState(choix.q)
  const [qPrecedent, setQPrecedent] = useState(choix.q)
  // La recherche a changé ailleurs (« Effacer la recherche », recherche fréquente, retour arrière) : le champ suit.
  if (choix.q !== qPrecedent) {
    setQPrecedent(choix.q)
    if (choix.q !== texte) setTexte(choix.q)
  }
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        onChange('q', texte.trim())
      }}
      className="flex flex-wrap gap-2.5 border-b border-border bg-card px-4 py-3.5 sm:rounded-lg sm:border sm:p-4"
    >
      <div className="flex flex-[1_1_100%] flex-col gap-0.5">
        <b className="text-xl font-bold text-foreground">{t('ecole.titreRecherche')}</b>
        <span className="text-sm text-muted-foreground">{t('ecole.sousRecherche')}</span>
      </div>
      <label className="flex h-11 min-w-0 flex-[1_1_100%] items-center gap-2 rounded-sm border border-input bg-card px-3.5 text-muted-foreground focus-within:border-ring focus-within:outline-2 focus-within:outline-ring">
        <Search className="size-[18px] shrink-0" strokeWidth={2.2} aria-hidden />
        <Input
          type="search"
          value={texte}
          onChange={(e) => {
            setTexte(e.target.value)
            onChange('q', e.target.value)
          }}
          aria-label={t('ecole.recherche')}
          placeholder={t('ecole.rechercheExemple')}
          className="h-auto border-0 bg-transparent px-0 focus-visible:outline-none"
        />
      </label>
      <ChampLieu valeur={choix.lieu} lieux={lieux} onChange={(v) => onChange('lieu', v)} />
      <Select value={choix.type || TOUS} onValueChange={(v) => onChange('type', v === TOUS ? '' : v)}>
        <SelectTrigger aria-label={t('ecole.listes.type')} className="min-w-0 flex-[1_1_100%] sm:flex-[1_1_0]">
          <span className="flex min-w-0 items-center gap-2">
            <GraduationCap className="size-[18px] text-muted-foreground" aria-hidden />
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={TOUS}>{t('ecole.tous.type')}</SelectItem>
          {GENRES_ECOLE.map((g) => (
            <SelectItem key={g} value={g}>
              {t(`ecole.titres.${g}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" size="lg" className="max-sm:w-full">
        {t('ecole.rechercher')}
      </Button>
      <div className="flex flex-[1_1_100%] flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-muted-foreground">{t('ecole.frequentes')}</span>
        {frequentes.map((f) => (
          <Button key={f.valeur} type="button" variant="outline" size="sm" aria-pressed={choix.q === f.valeur} className={cn(toggleVariants({ variant: 'outline' }), 'h-8 px-3 text-sm')} data-state={choix.q === f.valeur ? 'on' : 'off'} onClick={() => onChange('q', choix.q === f.valeur ? '' : f.valeur)}>
            {f.libelle}
          </Button>
        ))}
      </div>
    </form>
  )
}

/** Les écoles suivantes (`sens` 1) ou précédentes (-1) ; au bout, on repart de l'autre côté. */
function defiler(piste: HTMLElement, sens: 1 | -1) {
  const [a, b] = Array.from(piste.children) as HTMLElement[]
  const pas = a && b ? b.offsetLeft - a.offsetLeft : piste.clientWidth
  const doux = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  const auBout = sens === 1 ? piste.scrollLeft + piste.clientWidth >= piste.scrollWidth - 4 : piste.scrollLeft <= 4
  if (auBout) piste.scrollTo({ left: sens === 1 ? 0 : piste.scrollWidth, behavior: doux })
  else piste.scrollBy({ left: sens * pas, behavior: doux })
}

/** Toutes les 4 secondes, le carrousel avance d'une école. */
const INTERVALLE = 4000

/**
 * La première rangée de la page École (demande du client, 2026-12-19) : une
 * école de chaque type, qui défile seule de côté pour laisser venir les
 * suivantes. 4 cartes sur ordinateur, 2 sur tablette, une sur téléphone.
 * S'arrête au survol, au focus et au toucher ; ne défile pas seule si
 * « réduire les animations » est demandé.
 */
export function CarrouselEcoles({ ecoles }: { ecoles: EcoleResumee[] }) {
  const { t } = useTranslation('schools')
  const piste = useRef<HTMLDivElement>(null)
  const [survol, setSurvol] = useState(false)
  const [reduit] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const reprise = useRef<number | undefined>(undefined)
  const enPause = survol || reduit

  useEffect(() => {
    if (enPause || ecoles.length < 2) return
    const id = window.setInterval(() => {
      if (!document.hidden && piste.current) defiler(piste.current, 1)
    }, INTERVALLE)
    return () => window.clearInterval(id)
  }, [enPause, ecoles.length])
  useEffect(() => () => window.clearTimeout(reprise.current), [])

  const aller = (sens: 1 | -1) => piste.current && defiler(piste.current, sens)
  return (
    <section
      aria-roledescription={t('ecole.carrouselRole')}
      aria-label={t('ecole.carrousel')}
      className="group/carrousel relative"
      onMouseEnter={() => setSurvol(true)}
      onMouseLeave={() => setSurvol(false)}
      onFocus={() => setSurvol(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSurvol(false)}
      onTouchStart={() => {
        window.clearTimeout(reprise.current)
        setSurvol(true)
      }}
      onTouchEnd={() => {
        reprise.current = window.setTimeout(() => setSurvol(false), INTERVALLE * 2)
      }}
    >
      <div ref={piste} className="flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:scroll-px-0 sm:px-0">
        {ecoles.map((e, i) => (
          <div key={`${e.genre}-${e.id}`} role="group" aria-roledescription={t('ecole.diapositive')} aria-label={t('ecole.position', { n: i + 1, total: ecoles.length })} className="flex w-[86%] flex-none snap-start *:flex-1 sm:w-[calc((100%-0.75rem)/2)] lg:w-[calc((100%-2.25rem)/4)]">
            <VignetteEcole ecole={e} />
          </div>
        ))}
      </div>
      <Button type="button" variant="outline" size="icon" aria-label={t('ecole.precedent')} onClick={() => aller(-1)} className="absolute top-[86px] -left-3 z-20 border-border bg-card text-foreground shadow-thumb max-sm:hidden">
        <ChevronLeft className="size-5" aria-hidden />
      </Button>
      <Button type="button" variant="outline" size="icon" aria-label={t('ecole.suivant')} onClick={() => aller(1)} className="absolute top-[86px] -right-3 z-20 border-border bg-card text-foreground shadow-thumb max-sm:hidden">
        <ChevronRight className="size-5" aria-hidden />
      </Button>
    </section>
  )
}

/** Aucune école ne correspond à la recherche : « Effacer la recherche ». */
export function VideEcole({ titre, onEffacer }: { titre: string; onEffacer: () => void }) {
  const { t } = useTranslation('schools')
  return (
    <EmptyState
      icone={Search}
      titre={titre}
      className="rounded-none border-x-0 py-12 sm:rounded-lg sm:border-x"
      action={
        <Button variant="link" onClick={onEffacer}>
          {t('ecole.effacer')}
        </Button>
      }
    />
  )
}
