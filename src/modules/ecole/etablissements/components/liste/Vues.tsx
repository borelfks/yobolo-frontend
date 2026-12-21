import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Building2, CalendarDays, ChevronDown, ChevronRight, GraduationCap, MapPin, type LucideIcon } from 'lucide-react'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Checkbox } from '@/shared/shadcn/checkbox'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'
import type { Formation } from '@/shared/types'
import { CoeurFavori } from '@/modules/ecole/etablissements/components/Bases'
import { ChampFiltre, type GroupeFiltre, type OptionFiltre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { modeCours, type EcoleResumee } from '@/modules/ecole/etablissements/schoolListing'
import { useIconeFormation } from '@/shared/hooks/useIconeFormation'

/**
 * Une page d'un type d'école (filières, diplômes, régions, villes, cours ;
 * maquette, pages 18 à 20) : la colonne de choix à gauche, le contenu à
 * droite ; sur téléphone, le choix au-dessus (en liste déroulante).
 */
export function MiseEnPageVue({ colonne, children }: { colonne: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-4">
      {colonne}
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </div>
  )
}

/** Un groupe de la colonne : son titre et son nombre (une région et ses villes), ou rien pour une liste simple. */
export type GroupeColonne = GroupeFiltre & { nombre?: number }

/**
 * La colonne de choix d'une page (« Domaines de formation », « Niveau de
 * diplôme », « Régions du Cameroun », « Villes par région », « Mode de
 * cours ») : « Tous » puis les choix, avec leur nombre ; le choix courant en
 * bleu. Les groupes titrés s'ouvrent et se ferment (les villes d'une région).
 * Sur téléphone : la même liste dans un champ de filtre.
 */
export function ColonneChoix({ titre, icone: Icone, tous, valeur, groupes, total, onChange, intro, iconeTous: IconeTous }: { titre: string; icone: LucideIcon; tous: string; valeur: string; groupes: GroupeColonne[]; total: number; onChange: (v: string) => void; /** Une phrase sous le titre (la galerie). */ intro?: string; /** L'icône de « Tous » (la galerie : « Toutes les photos »). */ iconeTous?: LucideIcon }) {
  const ouvertDepart = groupes.find((g) => g.options.some((o) => o.valeur === valeur))?.titre ?? groupes[0]?.titre
  const [ouvert, setOuvert] = useState<string | undefined>(ouvertDepart)
  const ligne = (actif: boolean) => cn('h-auto w-full justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm whitespace-normal', actif ? 'bg-primary-soft font-bold text-primary hover:bg-primary-soft hover:text-primary' : 'font-normal text-foreground hover:bg-accent')
  return (
    <>
      <div className="px-4 lg:hidden">
        <ChampFiltre icone={Icone} libelle={titre} tous={tous} valeur={valeur} groupes={groupes} recherche={groupes.reduce((n, g) => n + g.options.length, 0) > 8 ? titre : undefined} onChange={onChange} />
      </div>
      <aside aria-label={titre} className="hidden rounded-lg border border-border bg-card p-3 lg:sticky lg:top-24 lg:block">
        <h2 className="flex items-center gap-2 px-1.5 pb-2.5 text-ui font-extrabold text-foreground">
          <Icone className="size-5 text-primary" aria-hidden />
          {titre}
        </h2>
        {intro && <p className="px-1.5 pb-3 text-sm text-muted-foreground">{intro}</p>}
        <ul className="flex flex-col gap-0.5">
          <li>
            <Button type="button" variant="ghost" aria-pressed={!valeur} onClick={() => onChange('')} className={ligne(!valeur)}>
              <span className="flex min-w-0 items-center gap-2.5">
                {IconeTous && <IconeTous className="size-[18px] shrink-0" aria-hidden />}
                {tous}
              </span>
              <span className="text-meta text-muted-foreground">{num(total)}</span>
            </Button>
          </li>
          {groupes.map((g, i) =>
            g.titre ? (
              <li key={g.titre} className="border-t border-border pt-0.5">
                <Button type="button" variant="ghost" aria-expanded={ouvert === g.titre} onClick={() => setOuvert(ouvert === g.titre ? undefined : g.titre)} className={ligne(false)}>
                  <span className="flex items-center gap-1.5 font-bold">
                    <ChevronDown className={cn('size-4 text-muted-foreground transition-transform motion-reduce:transition-none', ouvert !== g.titre && '-rotate-90')} aria-hidden />
                    {g.titre}
                  </span>
                  {g.nombre !== undefined && <span className="text-meta text-muted-foreground">{num(g.nombre)}</span>}
                </Button>
                {ouvert === g.titre && (
                  <ul className="flex flex-col gap-0.5 pl-5">
                    {g.options.map((o) => (
                      <li key={o.valeur}>
                        <Button type="button" variant="ghost" aria-pressed={o.valeur === valeur} onClick={() => onChange(o.valeur)} className={ligne(o.valeur === valeur)}>
                          <span className="flex min-w-0 items-center gap-2.5">
                            {o.icone && (
                              <span className={cn('grid size-7 shrink-0 place-items-center rounded-md', o.pastille)}>
                                <o.icone className="size-4" aria-hidden />
                              </span>
                            )}
                            <span className="min-w-0">{o.libelle}</span>
                          </span>
                          <span className="text-meta text-muted-foreground">{num(o.nombre ?? 0)}</span>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ) : (
              g.options.map((o) => (
                <li key={`${i}-${o.valeur}`}>
                  <Button type="button" variant="ghost" aria-pressed={o.valeur === valeur} onClick={() => onChange(o.valeur)} className={ligne(o.valeur === valeur)}>
                    <span className="flex min-w-0 items-center gap-2.5">
                      {o.icone && (
                        <span className={cn('grid size-7 shrink-0 place-items-center rounded-md', o.pastille)}>
                          <o.icone className="size-4" aria-hidden />
                        </span>
                      )}
                      <span className="min-w-0">{o.libelle}</span>
                    </span>
                    <span className="text-meta text-muted-foreground">{num(o.nombre ?? 0)}</span>
                  </Button>
                </li>
              ))
            ),
          )}
        </ul>
      </aside>
    </>
  )
}

/**
 * Une case d'une colonne de filtres : la case, l'icône s'il y en a une, le
 * libellé et le nombre ; cochée, la ligne passe en bleu (« Niveau de
 * diplôme », « Type de permis »).
 */
export function CaseFiltre({ coche, libelle, nombre, icone: Icone, pastille, onChange }: { coche: boolean; libelle: string; nombre?: number; icone?: LucideIcon; pastille?: string; onChange: (coche: boolean) => void }) {
  return (
    <label className={cn('flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors motion-reduce:transition-none', coche ? 'bg-primary-soft font-bold text-primary' : 'text-foreground hover:bg-accent')}>
      <Checkbox checked={coche} onCheckedChange={(c) => onChange(c === true)} />
      {Icone && <Icone className={cn('size-[18px] shrink-0', pastille)} aria-hidden />}
      <span className="min-w-0 flex-1 leading-snug break-words">{libelle}</span>
      {nombre !== undefined && <span className="text-meta font-normal text-muted-foreground">{num(nombre)}</span>}
    </label>
  )
}

/**
 * La colonne de choix à cocher (« Niveau de diplôme », maquette, image
 * « Diplômes des IPES », « Mode de cours », « Villes par région ») : « Tous »
 * puis une case par choix (et son icône s'il en a une), avec son nombre ; les
 * groupes titrés (une région et ses villes) s'ouvrent et se ferment ;
 * plusieurs choix possibles. Sur téléphone : un champ de filtre (un choix).
 */
export function ColonneCases({ titre, icone: Icone, tous, valeurs, groupes, total, onChange }: { titre: string; icone: LucideIcon; tous: string; valeurs: string[]; groupes: GroupeColonne[]; total: number; onChange: (v: string[]) => void }) {
  const [ouverts, setOuverts] = useState<string[]>(() => {
    const avecCoches = groupes.filter((g) => g.titre && g.options.some((o) => valeurs.includes(o.valeur))).map((g) => g.titre!)
    return avecCoches.length ? avecCoches : groupes[0]?.titre ? [groupes[0].titre] : []
  })
  const cases = (options: OptionFiltre[]) =>
    options.map((o) => (
      <li key={o.valeur}>
        <CaseFiltre coche={valeurs.includes(o.valeur)} libelle={o.libelle} nombre={o.nombre ?? 0} icone={o.icone} pastille={o.pastille} onChange={(c) => onChange(c ? [...valeurs, o.valeur] : valeurs.filter((v) => v !== o.valeur))} />
      </li>
    ))
  return (
    <>
      <div className="px-4 lg:hidden">
        <ChampFiltre icone={Icone} libelle={titre} tous={tous} valeur={valeurs[0] ?? ''} resume={valeurs.length > 1 ? valeurs.join(', ') : undefined} groupes={groupes} recherche={groupes.reduce((n, g) => n + g.options.length, 0) > 8 ? titre : undefined} onChange={(v) => onChange(v ? [v] : [])} />
      </div>
      <aside aria-label={titre} className="hidden rounded-lg border border-border bg-card p-3 lg:sticky lg:top-24 lg:block">
        <h2 className="flex items-center gap-2 px-1.5 pb-2.5 text-ui font-extrabold text-foreground">
          <Icone className="size-5 text-primary" aria-hidden />
          {titre}
        </h2>
        <ul className="flex flex-col gap-0.5">
          <li>
            <CaseFiltre coche={valeurs.length === 0} libelle={tous} nombre={total} onChange={() => onChange([])} />
          </li>
          {groupes.map((g, i) =>
            g.titre ? (
              <li key={g.titre} className="border-t border-border pt-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  aria-expanded={ouverts.includes(g.titre)}
                  onClick={() => setOuverts((o) => (o.includes(g.titre!) ? o.filter((x) => x !== g.titre) : [...o, g.titre!]))}
                  className="h-auto w-full justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm font-bold whitespace-normal text-foreground hover:bg-accent"
                >
                  <span className="flex items-center gap-1.5">
                    <ChevronDown className={cn('size-4 text-muted-foreground transition-transform motion-reduce:transition-none', !ouverts.includes(g.titre) && '-rotate-90')} aria-hidden />
                    {g.titre}
                  </span>
                  {g.nombre !== undefined && <span className="text-meta font-normal text-muted-foreground">{num(g.nombre)}</span>}
                </Button>
                {ouverts.includes(g.titre) && <ul className="flex flex-col gap-0.5 pl-4">{cases(g.options)}</ul>}
              </li>
            ) : (
              <li key={i}>
                <ul className="flex flex-col gap-0.5">{cases(g.options)}</ul>
              </li>
            ),
          )}
        </ul>
      </aside>
    </>
  )
}

/** Le titre d'une page et ce qui l'accompagne à droite (le tri, un lien). */
export function TitreVue({ titre, children }: { titre: string; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 px-4 py-1 sm:px-0.5">
      <h2 className="text-sm font-bold text-foreground">{titre}</h2>
      {children}
    </div>
  )
}

/** La grille des cartes d'une page : trois colonnes sur ordinateur (quatre pour les photos), deux sur tablette, une sur téléphone. */
export function GrilleVue({ children, photos }: { children: ReactNode; photos?: boolean }) {
  return <ul className={cn('grid grid-cols-1 gap-2.5 px-4 sm:grid-cols-2 sm:gap-3 sm:px-0', photos ? 'xl:grid-cols-4 lg:grid-cols-3' : 'xl:grid-cols-3')}>{children}</ul>
}

/**
 * Une carte qui mène plus loin (une filière, un diplôme, une région, une
 * ville) : une icône dans sa pastille ou une photo (avec un badge), le nom,
 * ce qu'elle contient (« 3 IPES · 5 formations ») et la flèche.
 */
export function CarteVue({ vers, titre, sousTitre, icone: Icone, pastille, image, badge }: { vers: string; titre: string; sousTitre: string; icone?: LucideIcon; pastille?: string; image?: string; badge?: string }) {
  const contenu = (
    <>
      {image && (
        <span className="relative block">
          <img src={image} alt="" className="h-[110px] w-full bg-border object-cover" />
          {badge && (
            <Badge variant="solid" className="absolute top-2 left-2 shadow-thumb">
              <MapPin aria-hidden />
              {badge}
            </Badge>
          )}
        </span>
      )}
      <span className={cn('flex flex-1 items-center gap-3', image ? 'px-3.5 py-3' : 'p-3.5')}>
        {Icone && (
          <span className={cn('grid size-12 shrink-0 place-items-center rounded-lg', pastille)}>
            <Icone className="size-6" aria-hidden />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-ui leading-tight font-extrabold text-foreground group-hover:text-primary">{titre}</span>
          <span className="flex items-center gap-1.5 text-meta text-muted-foreground">
            {image && <GraduationCap className="size-4 shrink-0" aria-hidden />}
            {sousTitre}
          </span>
        </span>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground">
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </span>
    </>
  )
  const classes = 'group flex h-full w-full flex-col overflow-hidden rounded-lg border border-border bg-card text-left no-underline transition-shadow hover:shadow-card-hover motion-reduce:transition-none'
  return (
    <li className="flex">
      <Lien to={vers} className={classes}>
        {contenu}
      </Lien>
    </li>
  )
}

/**
 * Une formation sur une ligne (pages « Cours (Jour/Soir) » et « Diplômes ») :
 * sa photo, son nom, l'établissement et son lieu, le mode de cours, le
 * diplôme, la durée, « Voir les détails » et le cœur. Pas de frais (refusés).
 * `filiere` : dans la fiche d'une école (onglet Formations), la filière et son
 * icône à la place du nom de l'école et de son lieu.
 */
export function LigneFormation({ formation: f, ecole: e, filiere }: { formation: Formation; ecole: Pick<EcoleResumee, 'nom' | 'image' | 'ville' | 'quartier'>; filiere?: boolean }) {
  const { t } = useTranslation('schools')
  const mode = modeCours(f.mode)
  const iconeFiliere = useIconeFormation()
  const apparence = iconeFiliere(f.filiere, f.domaine)
  return (
    <li className="flex gap-3 rounded-lg border border-border bg-card p-3 max-sm:flex-col sm:items-center sm:gap-4">
      <img src={f.image || e.image} alt="" className="h-[120px] w-full shrink-0 rounded-md bg-border object-cover sm:h-[92px] sm:w-[150px]" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="text-ui leading-tight font-extrabold">
          <Lien to={ROUTES.training(f.id)} className="text-primary no-underline hover:underline">
            {f.nom}
          </Lien>
        </h3>
        {filiere ? (
          f.filiere && (
            <span className="flex items-center gap-1.5 text-meta font-semibold text-foreground-soft">
              <span className={cn('grid size-6 shrink-0 place-items-center rounded-md', apparence.pastille)}>
                <apparence.icone className="size-3.5" aria-hidden />
              </span>
              {f.filiere}
            </span>
          )
        ) : (
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Building2 className="size-4 shrink-0" aria-hidden />
              {e.nom}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0" aria-hidden />
              {e.ville} – {e.quartier}
            </span>
          </span>
        )}
        <span className="flex flex-wrap items-center gap-2 pt-1">
          <Badge variant="blue">{f.diplome}</Badge>
          <Badge variant={mode.badge}>
            <mode.icone aria-hidden />
            {t(`vues.modes.${mode.cle}`)}
          </Badge>
          {f.dureeMois > 0 && (
            <span className="flex items-center gap-1.5 text-meta text-muted-foreground">
              <CalendarDays className="size-4" aria-hidden />
              {t('vues.mois', { count: f.dureeMois })}
            </span>
          )}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button asChild size="md" className="max-sm:flex-1">
          <Lien to={ROUTES.training(f.id)}>
            {t('vues.voirDetails')}
            <ArrowRight aria-hidden />
          </Lien>
        </Button>
        <CoeurFavori id={f.id} kind="formation" className="border border-border shadow-none" />
      </div>
    </li>
  )
}
