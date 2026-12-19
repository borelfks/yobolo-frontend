import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toggleVariants } from '@/shared/shadcn/variants'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { ROUTES } from '@/shared/utils/routes'
import type { GenreEcole } from '@/modules/ecole/etablissements/schoolListing'

const GENRES: { genre: GenreEcole; to: string }[] = [
  { genre: 'ipes', to: ROUTES.schoolType('ipes') },
  { genre: 'cfp', to: ROUTES.schoolType('cfp') },
  { genre: 'centres-linguistiques', to: ROUTES.schoolType('centres-linguistiques') },
  { genre: 'autres', to: ROUTES.schoolType('autres') },
  { genre: 'auto', to: ROUTES.drivingSchools },
]

/** Une rangée de pilules du canevas : défile de côté sur téléphone, passe à la ligne sur ordinateur. */
export function RangeePilules({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <div role={label ? 'group' : undefined} aria-label={label} className={cn('flex items-center gap-2 px-4 max-sm:overflow-x-auto max-sm:[scrollbar-width:none] sm:flex-wrap', className)}>
      {children}
    </div>
  )
}

/** Une pilule du haut d'une liste (type d'école, contrat) : un lien, la courante en vert. */
export type PiluleListe = { cle: string; vers: string; libelle: string; actif: boolean }

/**
 * L'en-tête des listes (IPES, CFP, Autres, Auto-écoles, offres d'emploi) :
 * titre, phrase d'introduction, pilules (les types d'école, ou celles données
 * par `pilules`, la courante en vert), puis, sous un filet, la recherche et la
 * rangée des filtres.
 */
export function EnteteListe({
  titre,
  intro,
  genre,
  nombres,
  pilules,
  pilulesAria,
  recherche,
  filtres,
  haut,
  sansTypes,
}: {
  titre: string
  intro: string
  genre?: GenreEcole
  nombres?: Record<GenreEcole, number>
  pilules?: PiluleListe[]
  pilulesAria?: string
  recherche?: ReactNode
  filtres?: ReactNode
  /** À la place des pilules : la rangée de cartes d'un type (liste, filières, diplômes…). */
  haut?: ReactNode
  /** Sans les pilules des types (une page de type : les autres types n'y apparaissent plus, maquette pages 18 à 20). */
  sansTypes?: boolean
}) {
  const { t } = useTranslation('schools')
  const liste: PiluleListe[] = pilules ?? GENRES.map((g) => ({ cle: g.genre, vers: g.to, libelle: t(`liste.genres.${g.genre}`, { n: nombres?.[g.genre] ?? 0 }), actif: g.genre === genre }))
  return (
    <section className="flex flex-col gap-3 border-b border-border bg-card pt-4 pb-3 sm:rounded-lg sm:border">
      <div className="flex flex-col gap-1 px-4">
        <h1 className="text-2xl font-extrabold tracking-[-0.01em] text-foreground sm:text-titre">{titre}</h1>
        <p className="text-sm text-muted-foreground">{intro}</p>
      </div>
      {haut ??
        (!sansTypes && (
          <nav aria-label={pilulesAria ?? t('liste.typesAria')}>
            <RangeePilules>
              {liste.map((p) => (
                <Lien
                  key={p.cle}
                  to={p.vers}
                  aria-current={p.actif ? 'page' : undefined}
                  data-state={p.actif ? 'on' : 'off'}
                  className={cn(toggleVariants({ variant: 'outline' }), 'flex-none border-input px-3 text-sm no-underline hover:border-foreground-soft data-[state=on]:hover:bg-success')}
                >
                  {p.libelle}
                </Lien>
              ))}
            </RangeePilules>
          </nav>
        ))}
      <div className="h-px bg-border" />
      {recherche}
      {filtres}
    </section>
  )
}
