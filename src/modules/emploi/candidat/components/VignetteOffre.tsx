import { useState, type ReactNode } from 'react'
import { BadgeCheck, BriefcaseBusiness, CalendarClock, CalendarDays, Clock, GraduationCap, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { OffreResumee } from '@/data/hooks'
import { CoeurFavori } from '@/modules/ecole/etablissements/components/Bases'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { SkeletonZone } from '@/shared/blocs/Squelettes'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Badge } from '@/shared/shadcn/badge'
import { Skeleton } from '@/shared/shadcn/skeleton'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { joursRestants } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'

/**
 * La date limite d'une offre, dite clairement : « Date limite : 16 déc. 2026 » ;
 * quand elle approche, les jours qui restent (« … · plus que 3 jours »,
 * « Date limite : aujourd’hui ») ; « Fermée ».
 */
export function LimiteOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  const [aujourdhui] = useState(() => new Date())
  const date = formaterDate(o.dateLimite, 'moyenne')
  if (o.etat === 'fermee') return <>{t('vignette.fermee')}</>
  if (o.etat !== 'bientot') return <>{t('vignette.limite', { date })}</>
  const jours = joursRestants(o, aujourdhui)
  return <>{jours <= 0 ? t('vignette.aujourdhui') : t('vignette.bientot', { date, count: jours })}</>
}

/** La couleur de l'argent d'une offre : le salaire en vert, le coût d'un apprentissage en ambre (à ne pas confondre), « Gratuit » en bleu. */
const FOND_ARGENT = { salaire: 'bg-success-soft text-success', cout: 'bg-warning-soft text-warning-strong', gratuit: 'bg-primary-tint text-primary-strong' } as const
const TEXTE_ARGENT = { salaire: 'text-success', cout: 'text-warning-strong', gratuit: 'text-primary-strong' } as const

/** Le nombre de compétences montrées en étiquettes ; les autres sont comptées (« +2 »). */
const COMPETENCES_VUES = 4

/**
 * Une offre dans la liste, en ligne (à la manière des sites d'emploi) : logo
 * de l'entreprise, poste, entreprise avec sa coche (validée par YIBOLO) et
 * domaines ; à droite le salaire, seulement s'il est saisi (ou, pour un
 * apprentissage, son coût ou « Gratuit ») ; lieu, contrat, niveau, début d'un
 * apprentissage, date de publication avec leur icône ; compétences en étiquettes et,
 * à droite, la date limite (ambre quand elle approche), avec « Candidature
 * envoyée ✓ » si la personne a déjà postulé (`envoyee`) ; le cœur. Pas de
 * bouton « Postuler » sur la ligne (demande du 2026-12-05) : on postule depuis
 * l'offre. Toute la carte mène à l'offre.
 */
export function VignetteOffre({ offre: o, envoyee = false }: { offre: OffreResumee; envoyee?: boolean }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const { contrat, argent, lieu } = useLibellesEmploi()
  const montants = argent(o)
  const autres = o.competences.length - COMPETENCES_VUES
  return (
    <article className="group relative flex gap-3 rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-card-hover motion-reduce:transition-none sm:gap-4 sm:p-5">
      <CoeurFavori id={o.id} kind="offre" className="absolute top-3 right-3 z-10 sm:top-4 sm:right-4" />
      <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} className="size-12 shrink-0 rounded-md border border-border text-sm sm:size-16 sm:text-base" />

      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex items-start gap-4 pr-11 sm:pr-12">
          <div className="min-w-0 flex-1">
            <h3 className="text-base leading-[1.3] font-extrabold sm:text-lg">
              {/* Le lien couvre toute la carte ; le cœur et l'action restent au-dessus. */}
              <Lien to={ROUTES.offre(o.id)} className="text-foreground no-underline group-hover:text-primary group-hover:underline after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring">
                {o.titre}
              </Lien>
            </h3>
            <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 text-sm">
              <span className="font-semibold text-foreground-soft">{o.entreprise.nom}</span>
              <BadgeCheck aria-hidden className="size-4 shrink-0 text-primary" />
              <span className="sr-only">{t('liste.entrepriseValidee')}</span>
              {/* Sur téléphone, les domaines ont leur ligne, sans le point. */}
              {o.domainesNoms.length > 0 && (
                <span className="text-muted-foreground max-sm:basis-full">
                  <span className="max-sm:hidden">· </span>
                  {o.domainesNoms.join(', ')}
                </span>
              )}
            </p>
          </div>
          {montants.length > 0 && (
            <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
              {montants.map((m) => (
                <span key={m.genre} className={cn('rounded-full px-3 py-1 text-sm font-bold', FOND_ARGENT[m.genre])}>
                  {m.libelle}
                </span>
              ))}
            </div>
          )}
        </div>

        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-meta text-muted-foreground">
          <Info icone={<MapPin />}>{lieu(o)}</Info>
          <Info icone={<BriefcaseBusiness />}>{contrat(o)}</Info>
          <Info icone={<GraduationCap />}>{tc(`emploi.niveaux.${o.niveau}`)}</Info>
          {o.dateDebut && <Info icone={<CalendarDays />}>{t('liste.debut', { date: formaterDate(o.dateDebut, 'moyenne') })}</Info>}
          <Info icone={<Clock />}>{t('liste.publiee', { quand: dateRelative(o.le, { semaine: false, style: 'long' }) })}</Info>
        </ul>

        {montants.length > 0 && (
          <p className="flex flex-wrap gap-x-3 text-sm font-bold sm:hidden">
            {montants.map((m) => (
              <span key={m.genre} className={TEXTE_ARGENT[m.genre]}>
                {m.libelle}
              </span>
            ))}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {o.competences.length > 0 && (
            <ul className="flex min-w-0 flex-wrap gap-1.5" aria-label={t('liste.competences')}>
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
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:ml-auto">
            {envoyee && <Badge variant="green">{t('offre.envoyee.bouton')}</Badge>}
            <span className={cn('flex items-center gap-1.5 text-meta', o.etat === 'bientot' ? 'font-semibold text-warning-strong' : 'text-muted-foreground')}>
              <CalendarClock aria-hidden className="size-4 shrink-0" />
              <LimiteOffre offre={o} />
            </span>
          </div>
        </div>
      </div>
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
        <div key={i} className="flex gap-3 rounded-lg border border-border bg-card p-4 sm:gap-4 sm:p-5">
          <Skeleton className="size-12 shrink-0 rounded-md sm:size-16" />
          <div className="flex flex-1 flex-col gap-2.5">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3.5 w-3/4" />
            <div className="flex gap-1.5">
              {Array.from({ length: 3 }, (_, j) => (
                <Skeleton key={j} className="h-6 w-20 rounded-full" />
              ))}
            </div>
          </div>
        </div>
      ))}
    </SkeletonZone>
  )
}
