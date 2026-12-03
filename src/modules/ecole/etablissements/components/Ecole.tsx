import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, FileText, GraduationCap, Layers, MapPin, Search, type LucideIcon } from 'lucide-react'
import { EmptyState } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'
import { toggleVariants } from '@/shared/shadcn/variants'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { GrilleVignettes, VignetteEcole } from '@/modules/ecole/etablissements/components/Vignette'
import type { EcoleResumee, GenreEcole } from '@/modules/ecole/etablissements/schoolListing'

/** Valeur de « Tous » dans une liste (une valeur vide n'est pas permise). */
const TOUS = '*'

/** Les choix de la recherche de la page École (tous dans l'adresse). */
export type ChoixEcole = { q: string; type: string; domaine: string; diplome: string; ville: string }
type CleChoix = Exclude<keyof ChoixEcole, 'q'>

/** Une liste de la recherche (type, domaine, diplôme, ville) : son icône, « Tous … », puis ses valeurs. */
function ListeRecherche({ libelle, tous, icone: Icone, valeur, options, onChange }: { libelle: string; tous: string; icone: LucideIcon; valeur: string; options: { valeur: string; libelle: string }[]; onChange: (v: string) => void }) {
  return (
    <Select value={valeur || TOUS} onValueChange={(v) => onChange(v === TOUS ? '' : v)}>
      <SelectTrigger aria-label={libelle} className="min-w-0 flex-[1_1_100%] sm:flex-[1_1_0]">
        <span className="flex min-w-0 items-center gap-2">
          <Icone className="size-[18px] text-muted-foreground" aria-hidden />
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={TOUS}>{tous}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.valeur} value={o.valeur}>
            {o.libelle}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * La recherche de la page École (canevas « École ») : « Que cherchez-vous ? »,
 * le texte (formation, métier, établissement), le type, le domaine, le
 * diplôme, la ville, « Rechercher », puis les recherches fréquentes. Le texte
 * filtre en direct ; les listes aussi.
 */
export function RechercheEcole({ choix, options, frequentes, onChange }: { choix: ChoixEcole; options: Record<CleChoix, { valeur: string; libelle: string }[]>; frequentes: { libelle: string; valeur: string }[]; onChange: (cle: keyof ChoixEcole, valeur: string) => void }) {
  const { t } = useTranslation('schools')
  const [texte, setTexte] = useState(choix.q)
  const [qPrecedent, setQPrecedent] = useState(choix.q)
  // La recherche a changé ailleurs (« Effacer la recherche », recherche fréquente, retour arrière) : le champ suit.
  if (choix.q !== qPrecedent) {
    setQPrecedent(choix.q)
    if (choix.q !== texte) setTexte(choix.q)
  }
  const listes: { cle: CleChoix; icone: LucideIcon }[] = [
    { cle: 'type', icone: GraduationCap },
    { cle: 'domaine', icone: Layers },
    { cle: 'diplome', icone: FileText },
    { cle: 'ville', icone: MapPin },
  ]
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
      {listes.map((l) => (
        <ListeRecherche key={l.cle} libelle={t(`ecole.listes.${l.cle}`)} tous={t(`ecole.tous.${l.cle}`)} icone={l.icone} valeur={choix[l.cle]} options={options[l.cle]} onChange={(v) => onChange(l.cle, v)} />
      ))}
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

/**
 * Une rangée de la page École (IPES, CFP, Autres établissements, Auto-écoles) :
 * titre, chiffres du type, « Voir les … » vers sa liste, puis les vignettes.
 */
export function RangeeEcole({ genre, lien, tous, montres, cherche }: { genre: GenreEcole; lien: string; tous: EcoleResumee[]; montres: EcoleResumee[]; cherche: boolean }) {
  const { t } = useTranslation('schools')
  const codes = [...new Set(tous.flatMap((e) => e.permis))].sort()
  const sous = cherche
    ? t('ecole.resultats', { count: montres.length, total: tous.length })
    : genre === 'auto'
      ? t('ecole.sousAuto', { count: tous.length, de: codes[0], a: codes[codes.length - 1] })
      : t('ecole.sousEtablissements', { count: tous.length, formations: t('vignette.formations', { count: tous.reduce((n, e) => n + e.formations.length, 0) }) })
  const titreId = `ecole-${genre}`
  return (
    <section aria-labelledby={titreId} className="flex flex-col gap-3.5 border-y border-border bg-card py-4 sm:rounded-lg sm:border sm:pt-[18px]">
      <div className="flex items-end justify-between gap-3 px-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id={titreId} className="text-xl font-bold text-foreground">
            {t(`ecole.titres.${genre}`)}
          </h2>
          <span className="text-sm text-muted-foreground">{sous}</span>
        </div>
        <Lien to={lien} className="inline-flex items-center gap-1 text-sm font-bold whitespace-nowrap text-primary no-underline hover:underline">
          {t(`ecole.voir.${genre}`, { count: tous.length })}
          <ArrowRight className="size-[18px]" aria-hidden />
        </Lien>
      </div>
      <GrilleVignettes className="sm:px-4">
        {montres.map((e) => (
          <VignetteEcole key={e.id} ecole={e} />
        ))}
      </GrilleVignettes>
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
