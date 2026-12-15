import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BadgeCheck, CalendarDays, Clock, MapPin, Users } from 'lucide-react'
import type { ConsultantResume } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ModesIntervention, PaveService, PhotoConsultant, TypeService } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { modesDuConsultant } from '@/modules/consultation/consultants/consultantsListing'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { CoeurFavori, NoteCourte } from '@/modules/ecole/etablissements/components/Bases'
import { SkeletonZone } from '@/shared/blocs/Squelettes'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Skeleton } from '@/shared/shadcn/skeleton'
import type { ServiceConsultant } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import type { AnneesExperience } from '@/shared/utils/consultation'
import type { Disponibilite } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'
import { useCollection } from '@/data'
import { cn } from '@/shared/utils/cn'
import { prochaineSession } from '@/shared/utils/formations'
import { dateEtHeure } from '@/shared/utils/reservations'

/**
 * Un consultant dans la liste (image du client « Trouvez un expert ») : photo,
 * nom avec la coche de YIBOLO, titre, note, expérience, domaines en étiquettes,
 * lieu, modes d'intervention et disponibilité (son prochain créneau libre), le
 * cœur des favoris, « Voir le profil » et « Demander une consultation ». Pas de
 * prix sur une vignette.
 */
export function VignetteConsultant({ c, dispo }: { c: ConsultantResume; dispo?: Disponibilite }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'vignette' })
  const { t: tc } = useTranslation()
  const formations = c.services.filter((s) => s.type === 'formation').length
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-card-hover sm:p-5">
      <div className="flex gap-3 sm:gap-4">
        <PhotoConsultant src={c.photo || undefined} nom={c.nom} civilite={c.civilite} className="size-14 text-base sm:size-20 sm:text-xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="flex flex-wrap items-center gap-1.5 text-base leading-[1.3] font-extrabold sm:text-lg">
                <Lien to={ROUTES.consultant(c.id)} className="break-words text-foreground hover:text-primary hover:underline">
                  {c.nom}
                </Lien>
                <BadgeCheck role="img" aria-label={t('verifie')} className="size-[18px] shrink-0 text-primary" />
              </h3>
              {c.titre && <p className="text-sm font-semibold break-words text-foreground-soft">{c.titre}</p>}
            </div>
            <CoeurFavori id={c.id} kind="consultant" className="shrink-0" />
          </div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted-foreground">
            <NoteCourte note={c.note} nbAvis={c.nbAvis} />
            {c.experience && <span>{t('experience', { duree: tc(`consultation.experiences.${c.experience as AnneesExperience}`) })}</span>}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {c.domainesNoms.map((d) => (
              <li key={d}>
                <Badge variant="gray">{d}</Badge>
              </li>
            ))}
            {formations > 0 && (
              <li>
                <Badge variant="violet">{t('formations', { n: formations })}</Badge>
              </li>
            )}
          </ul>
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-meta text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden />
              {t('lieu', { ville: c.ville })}
            </li>
            <li>
              <ModesIntervention modes={modesDuConsultant(c)} />
            </li>
            {dispo && (
              <li className="flex items-center gap-1.5 font-semibold text-success">
                <CalendarDays className="size-4" aria-hidden />
                {t(`dispo.${dispo}`)}
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
        <Button asChild variant="secondary" size="md">
          <Lien to={ROUTES.consultant(c.id)}>{t('voirProfil')}</Lien>
        </Button>
        <CommeClient expertId={c.id}>
          <Button asChild size="md">
            <Lien to={ROUTES.demander(c.id)}>{t('demander')}</Lien>
          </Button>
        </CommeClient>
      </div>
    </article>
  )
}

/** Une formation dans la vue « Formations » : son format, son titre, son consultant (vérifié), sa durée, ses participants, ses modes. Pas de prix. */
export function VignetteFormation({ s, c }: { s: ServiceConsultant; c: ConsultantResume }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'vignette' })
  const { dureeDe } = useTextesService()
  const [maintenant] = useState(() => new Date())
  const prochaine = prochaineSession(s.id, useCollection('sessionsFormation'), useCollection('inscriptionsFormation'), maintenant)
  return (
    <article className="group relative flex gap-3 rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-card-hover sm:gap-4 sm:p-5">
      <PaveService type="formation" className="size-14 sm:size-20 [&_svg]:sm:size-9" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <TypeService s={s} />
          <h3 className="text-base leading-[1.3] font-extrabold break-words sm:text-lg">
            <Lien to={ROUTES.formationConsultant(s.id)} className="text-foreground no-underline group-hover:text-primary group-hover:underline after:absolute after:inset-0 after:rounded-lg">
              {s.titre}
            </Lien>
          </h3>
          <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground-soft">
            <PhotoConsultant src={c.photo || undefined} nom={c.nom} civilite={c.civilite} className="size-6 text-legende" />
            {c.nom}
            <BadgeCheck role="img" aria-label={t('verifie')} className="size-4 text-primary" />
            {c.domainesNoms[0] && <span className="font-normal text-muted-foreground">· {c.domainesNoms[0]}</span>}
          </p>
        </div>
        <CoeurFavori id={s.id} kind="formationConsultant" className="relative z-10 shrink-0" />
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-meta text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden />
            {dureeDe(s)}
          </li>
          {s.participants && (
            <li className="flex items-center gap-1.5">
              <Users className="size-4" aria-hidden />
              {t('participants', { count: s.participants })}
            </li>
          )}
          <li>
            <ModesIntervention modes={s.modes} />
          </li>
        </ul>
        <p className={cn('flex items-center gap-1.5 text-meta font-semibold', prochaine ? 'text-success' : 'text-muted-foreground')}>
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          {prochaine ? t('prochaineSession', { quand: dateEtHeure(prochaine.quand) }) : t('aucuneSession')}
        </p>
      </div>
    </article>
  )
}

/** Le squelette de la liste : des vignettes de la même forme. */
export function SqueletteConsultants() {
  return (
    <SkeletonZone className="flex flex-col gap-2.5 px-3 sm:px-0">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-4 rounded-lg border border-border bg-card p-5">
          <Skeleton className="size-20 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </SkeletonZone>
  )
}

/** Ce qui ne s'affiche qu'à un client possible : pas au consultant lui-même. */
function CommeClient({ expertId, children }: { expertId: string; children: ReactNode }) {
  const { account } = useSession()
  return account?.consultantId === expertId ? null : children
}
