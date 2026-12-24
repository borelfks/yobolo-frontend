import type { ReactNode } from 'react'
import { BadgeCheck, BriefcaseBusiness, CalendarClock, CalendarDays, ChevronRight, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { OffreResumee } from '@/data/hooks'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { LimiteOffre } from '@/shared/blocs/Offre'
import { SkeletonZone } from '@/shared/blocs/Squelettes'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Badge } from '@/shared/shadcn/badge'
import { Skeleton } from '@/shared/shadcn/skeleton'
import { buttonVariants } from '@/shared/shadcn/variants'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { ROUTES } from '@/shared/utils/routes'

/** Le nombre de compétences montrées en étiquettes ; les autres sont comptées (« +2 »). */
const COMPETENCES_VUES = 4

/**
 * Une offre dans la liste, comme l'image du client (2026-12-24) : le logo de
 * l'entreprise et un trait ; l'entreprise avec sa coche (validée par YIBOLO),
 * le poste, puis le lieu, le type d'offre seul (« Emploi », sans contrat ni
 * durée, comme l'image ; un stage ou un apprentissage dit sa durée, « 3 mois ») et la date limite (ambre quand elle approche) ;
 * pas de salaire ni de coût sur la ligne (retirés à la demande : ils sont sur
 * la page de l'offre) ; les compétences en étiquettes, « Candidature envoyée ✓ » si la
 * personne a postulé (`envoyee`) ; « Voir l’offre » (« Voir le stage », « Voir
 * le contrat ») à droite (dessous sur
 * téléphone). Toute la carte mène à l'offre ; pas de « Postuler » sur la ligne.
 */
export function VignetteOffre({ offre: o, envoyee = false }: { offre: OffreResumee; envoyee?: boolean }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const { lieu } = useLibellesEmploi()
  const autres = o.competences.length - COMPETENCES_VUES
  return (
    <article className="group relative flex flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-card-hover motion-reduce:transition-none sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 gap-3 sm:gap-5">
        <div className="flex shrink-0 items-start sm:items-center sm:border-r sm:border-border sm:pr-5">
          <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 rounded-md border border-border text-sm sm:size-20 sm:text-base" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="min-w-0">
            <p className="flex min-w-0 items-center gap-1.5 text-sm">
              {/* Le nom de l'entreprise mène à sa page (au-dessus du lien de la carte). */}
              <Lien to={ROUTES.entrepriseEmploi(o.entreprise.id)} className="relative z-10 min-w-0 font-bold text-foreground-soft no-underline hover:text-primary hover:underline">
                {o.entreprise.nom}
              </Lien>
              <BadgeCheck aria-hidden className="size-4 shrink-0 text-primary" />
              <span className="sr-only">{t('liste.entrepriseValidee')}</span>
            </p>
            <h3 className="mt-0.5 text-base leading-[1.3] font-extrabold sm:text-lg">
              {/* Le lien couvre toute la carte ; le nom de l'entreprise reste au-dessus. */}
              <Lien to={ROUTES.offre(o.id)} className="text-foreground no-underline group-hover:text-primary group-hover:underline after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring">
                {o.titre}
              </Lien>
            </h3>
          </div>

          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-meta text-muted-foreground">
            <Info icone={<MapPin />}>{lieu(o)}</Info>
            <Info icone={<BriefcaseBusiness />}>{tc(`emploi.contrats.${o.contrat}`)}</Info>
            {/* Un stage ou un apprentissage dit sa durée, sinon « Durée précisée par l’entreprise » ou « Durée définie dans le contrat » (images du client). */}
            {o.contrat !== 'Emploi' && <Info icone={<CalendarDays />}>{o.dureeMois ? t('liste.dureeMois', { count: o.dureeMois }) : o.contrat === 'Stage' ? t('liste.dureeEntreprise') : t('liste.dureeContrat')}</Info>}
            <Info icone={<CalendarClock />} className={cn(o.etat === 'bientot' && 'font-semibold text-warning-strong')}>
              <LimiteOffre offre={o} />
            </Info>
          </ul>

          {(o.competences.length > 0 || envoyee) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Un stage, un apprentissage : « Compétences à acquérir : » devant les étiquettes (images du client). */}
              {o.competences.length > 0 && o.contrat !== 'Emploi' && <span className="text-meta font-bold text-foreground">{t('liste.competencesAcquerir')}</span>}
              {o.competences.length > 0 && (
                <ul className="contents" aria-label={o.contrat === 'Emploi' ? t('liste.competences') : t('offre.competencesAcquerir')}>
                  {o.competences.slice(0, COMPETENCES_VUES).map((c) => (
                    <li key={c}>
                      <Badge variant="blue" className="h-auto min-h-6 font-semibold whitespace-normal">
                        {c}
                      </Badge>
                    </li>
                  ))}
                  {autres > 0 && (
                    <li>
                      <Badge variant="gray">+{autres}</Badge>
                    </li>
                  )}
                </ul>
              )}
              {envoyee && <Badge variant="green">{t('offre.envoyee.bouton')}</Badge>}
            </div>
          )}
        </div>
      </div>

      {/* Le bouton de l'image ; le clic passe par le lien de la carte, qui le couvre. */}
      <span aria-hidden className={cn(buttonVariants({ variant: 'outline', size: 'md' }), 'shrink-0 group-hover:border-primary group-hover:text-primary max-sm:w-full')}>
        {t(`liste.parType.${o.contrat}.voir`)}
        <ChevronRight className="size-4" />
      </span>
    </article>
  )
}

/** Une information de la ligne d'une offre, avec son icône. */
function Info({ icone, className, children }: { icone: ReactNode; className?: string; children: ReactNode }) {
  return (
    <li className={cn('flex min-w-0 items-center gap-1.5 [&>svg]:size-4 [&>svg]:shrink-0', className)}>
      {icone}
      <span className="min-w-0">{children}</span>
    </li>
  )
}

/** Squelette de la liste des offres (même forme que les lignes). */
export function SqueletteOffres({ nombre = 4 }: { nombre?: number }) {
  return (
    <SkeletonZone className="flex flex-col gap-2.5 px-3 sm:px-0">
      {Array.from({ length: nombre }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
          <div className="flex flex-1 gap-3 sm:gap-5">
            <Skeleton className="size-14 shrink-0 rounded-md sm:size-20" />
            <div className="flex flex-1 flex-col gap-2.5">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-3.5 w-3/4" />
              <div className="flex gap-1.5">
                {Array.from({ length: 3 }, (_, j) => (
                  <Skeleton key={j} className="h-6 w-20 rounded-full" />
                ))}
              </div>
            </div>
          </div>
          <Skeleton className="h-9 w-full rounded-full sm:w-32" />
        </div>
      ))}
    </SkeletonZone>
  )
}
