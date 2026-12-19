import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Building2, Car, ChevronDown, GraduationCap, Languages, LayoutGrid, MapPin, Search, Users, type LucideIcon } from 'lucide-react'
import { EmptyState } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/shadcn/command'
import { Input } from '@/shared/shadcn/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/shadcn/popover'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/shared/shadcn/select'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'
import { VignetteEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { GENRES_ECOLE, lireLieu, type EcoleResumee, type GenreEcole, type Lieu, type LieuxEcoles } from '@/modules/ecole/etablissements/schoolListing'

/** Valeur de « Tous les types » dans la liste (une valeur vide n'est pas permise). */
const TOUS = '*'

/** Chaque carte de type : son icône, sa teinte et la page de sa liste. */
const TYPES: Record<GenreEcole, { icone: LucideIcon; pastille: string; vers: string }> = {
  ipes: { icone: GraduationCap, pastille: 'bg-primary-tint text-primary', vers: ROUTES.schoolType('ipes') },
  cfp: { icone: Users, pastille: 'bg-tone-violet-soft text-tone-violet', vers: ROUTES.schoolType('cfp') },
  'centres-linguistiques': { icone: Languages, pastille: 'bg-tone-pink-soft text-tone-pink', vers: ROUTES.schoolType('centres-linguistiques') },
  auto: { icone: Car, pastille: 'bg-tone-orange-soft text-tone-orange', vers: ROUTES.drivingSchools },
  autres: { icone: LayoutGrid, pastille: 'bg-tone-teal-soft text-tone-teal', vers: ROUTES.schoolType('autres') },
}

/**
 * Les cartes des types en haut de la page École (maquette, page 4 ; demande
 * du 2026-12-19) : « Toutes les écoles » (la page même, en bleu), puis IPES,
 * CFP, Centres linguistiques, Auto-écoles, Autres, avec leur nombre (calculé) ;
 * chacune mène à la liste de son type. Sur téléphone, 3 par ligne, compactes
 * (icône au-dessus du nom) : les six se voient d'un coup.
 */
export function TypesEcole({ nombres, total }: { nombres: Record<GenreEcole, number>; total: number }) {
  const { t } = useTranslation('schools')
  const cartes = [
    { cle: 'toutes', libelle: t('ecole.toutes'), nombre: total, icone: Building2, pastille: '', vers: ROUTES.schools, actif: true },
    ...GENRES_ECOLE.map((g) => ({ cle: g, libelle: t(`ecole.types.${g}`), nombre: nombres[g], ...TYPES[g], actif: false })),
  ]
  return (
    <nav aria-label={t('ecole.typesAria')}>
      <ul className="grid grid-cols-3 gap-2 px-4 pt-3 sm:gap-2.5 sm:px-0 sm:pt-0 lg:grid-cols-6">
        {cartes.map(({ cle, libelle, nombre, icone: Icone, pastille, vers, actif }) => (
          <li key={cle} className="flex min-w-0">
            <Lien
              to={vers}
              aria-current={actif ? 'page' : undefined}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-lg border px-1.5 py-2.5 text-center no-underline transition-colors motion-reduce:transition-none sm:flex-row sm:gap-3 sm:px-3.5 sm:py-3 sm:text-left',
                actif ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:border-primary hover:shadow-card-hover',
              )}
            >
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-full sm:size-11', actif ? 'bg-primary-foreground/15' : pastille)}>
                <Icone className="size-[18px] sm:size-[22px]" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-meta leading-tight font-extrabold sm:text-ui">{libelle}</span>
                <span className={cn('text-legende font-semibold sm:text-meta', actif ? 'text-primary-foreground' : 'text-muted-foreground')}>({num(nombre)})</span>
              </span>
            </Lien>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Le libellé d'un lieu dans la langue des données (« Bastos, Yaoundé »). */
function nomDuLieu(l: Lieu) {
  return l.nature === 'r' ? l.region : l.nature === 'v' ? l.ville : `${l.quartier}, ${l.ville}`
}

/** Le contenu d'un champ de la recherche (maquette) : l'icône, le libellé en gras, la valeur choisie (ou l'aide) dessous. */
function ContenuChamp({ icone: Icone, libelle, aide, children }: { icone: LucideIcon; libelle: string; aide: boolean; children: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
      <Icone className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="flex min-w-0 flex-col leading-tight">
        <b className="text-sm font-bold text-foreground">{libelle}</b>
        <span className={cn('truncate text-meta', aide ? 'font-normal text-muted-foreground' : 'font-semibold text-foreground')}>{children}</span>
      </span>
    </span>
  )
}

/** « Localisation » : une région, une ville ou un quartier, dans une liste avec recherche. */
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
          className="h-12 min-w-0 flex-[1_1_100%] justify-between rounded-sm border-input bg-card px-3 hover:border-foreground hover:bg-card sm:flex-[1_1_0]"
        >
          <ContenuChamp icone={MapPin} libelle={t('ecole.listes.lieu')} aide={!lieu}>
            {lieu ? nomDuLieu(lieu) : t('ecole.localisationAide')}
          </ContenuChamp>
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
 * La recherche de la page École, comme sur la maquette mais dans le style de
 * l'application (demande du client du 2026-12-19) : « Que cherchez-vous ? »,
 * puis sur une ligne « Rechercher une école » (nom, formation, quartier,
 * permis), Localisation (région, ville, quartier), Type d'école et
 * « Rechercher ». Le texte filtre en direct ; les listes aussi.
 */
export function RechercheEcole({ choix, lieux, onChange }: { choix: ChoixEcole; lieux: LieuxEcoles; onChange: (cle: keyof ChoixEcole, valeur: string) => void }) {
  const { t } = useTranslation('schools')
  const [texte, setTexte] = useState(choix.q)
  const [qPrecedent, setQPrecedent] = useState(choix.q)
  // La recherche a changé ailleurs (« Effacer la recherche », retour arrière) : le champ suit.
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
      <b className="flex-[1_1_100%] text-xl font-bold text-foreground">{t('ecole.titreRecherche')}</b>
      <label className="flex h-12 min-w-0 flex-[1_1_100%] items-center gap-2.5 rounded-sm border border-input bg-card px-3.5 text-muted-foreground focus-within:border-ring focus-within:outline-2 focus-within:outline-ring lg:flex-[1.3_1_0]">
        <Search className="size-5 shrink-0" strokeWidth={2.2} aria-hidden />
        <Input
          type="search"
          value={texte}
          onChange={(e) => {
            setTexte(e.target.value)
            onChange('q', e.target.value)
          }}
          aria-label={t('ecole.recherche')}
          placeholder={t('ecole.recherche')}
          className="h-auto border-0 bg-transparent px-0 focus-visible:outline-none"
        />
      </label>
      <ChampLieu valeur={choix.lieu} lieux={lieux} onChange={(v) => onChange('lieu', v)} />
      <Select value={choix.type || TOUS} onValueChange={(v) => onChange('type', v === TOUS ? '' : v)}>
        <SelectTrigger size="lg" aria-label={t('ecole.listes.type')} className="min-w-0 flex-[1_1_100%] px-3 hover:border-foreground sm:flex-[1_1_0]">
          <ContenuChamp icone={GraduationCap} libelle={t('ecole.listes.type')} aide={!choix.type}>
            {choix.type ? t(`ecole.titres.${choix.type}`) : t('ecole.typeAide')}
          </ContenuChamp>
        </SelectTrigger>
        {/* Sous le champ : sans valeur affichée dans le champ, la liste « alignée sur le choix » ne se placerait pas. */}
        <SelectContent position="popper" align="start" className="w-(--radix-select-trigger-width)">
          <SelectItem value={TOUS}>{t('ecole.tous.type')}</SelectItem>
          {GENRES_ECOLE.map((g) => (
            <SelectItem key={g} value={g}>
              {t(`ecole.titres.${g}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" size="lg" className="h-12 max-sm:w-full">
        <Search className="size-[18px]" strokeWidth={2.4} aria-hidden />
        {t('ecole.rechercher')}
      </Button>
    </form>
  )
}

/**
 * Fait partir toutes les écoles visibles d'un coup (4 sur ordinateur, 2 sur
 * tablette, une sur téléphone) pour laisser venir les suivantes ; au bout, on
 * repart du début.
 */
function pageSuivante(piste: HTMLElement) {
  const [a, b] = Array.from(piste.children) as HTMLElement[]
  const pas = a && b ? b.offsetLeft - a.offsetLeft : piste.clientWidth
  const visibles = Math.max(1, Math.round(piste.clientWidth / pas))
  const auBout = piste.scrollLeft + piste.clientWidth >= piste.scrollWidth - 4
  piste.scrollTo({ left: auBout ? 0 : piste.scrollLeft + visibles * pas, behavior: 'smooth' })
}

/** Toutes les 3 secondes, les écoles visibles laissent la place aux suivantes. */
const INTERVALLE = 3000

/**
 * La première rangée de la page École (demande du client, 2026-12-19) : une
 * école de chaque type, qui défile seule : toutes les 3 secondes, les 4 cartes
 * visibles partent ensemble (2 sur tablette, une sur téléphone) et les
 * suivantes arrivent ; pas de flèches (demande du 2026-12-19).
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
      if (!document.hidden && piste.current) pageSuivante(piste.current)
    }, INTERVALLE)
    return () => window.clearInterval(id)
  }, [enPause, ecoles.length])
  useEffect(() => () => window.clearTimeout(reprise.current), [])

  return (
    <section
      aria-roledescription={t('ecole.carrouselRole')}
      aria-label={t('ecole.carrousel')}
      className="relative"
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
