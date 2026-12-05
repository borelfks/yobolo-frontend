import { Banknote, CalendarClock, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { OffreResumee } from '@/data/hooks'
import { CoeurFavori } from '@/modules/ecole/etablissements/components/Bases'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Badge } from '@/shared/shadcn/badge'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'

/** La date limite d'une offre : « Jusqu’au 16 déc. 2026 », « Se termine bientôt : 6 déc. 2026 » ou « Fermée ». */
export function LimiteOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  const date = formaterDate(o.dateLimite, 'moyenne')
  if (o.etat === 'fermee') return <>{t('vignette.fermee')}</>
  return <>{o.etat === 'bientot' ? t('vignette.bientot', { date }) : t('vignette.jusquau', { date })}</>
}

/**
 * La vignette d'une offre (liste des offres) : en tête l'entreprise (logo,
 * nom, domaines du poste) et le cœur ; puis le poste, le contrat et le mode
 * de travail en badges, le lieu et le salaire avec leur icône, les
 * compétences sur une ligne, et la date limite en pied (ambre quand elle
 * approche). Le salaire est toujours affiché : le montant en vert, sinon
 * « Salaire à négocier ». Toutes les vignettes ont la même hauteur ; toute la
 * carte mène à l'offre.
 */
export function VignetteOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation()
  const { contrat, salaire, lieu } = useLibellesEmploi()
  const montant = !!(o.salaireMin || o.salaireMax)
  return (
    <article className="group relative flex flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-card-hover motion-reduce:transition-none">
      <CoeurFavori id={o.id} kind="offre" className="absolute top-3 right-3 z-10" />

      <div className="flex min-w-0 items-center gap-3 pr-11">
        <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} className="size-12 shrink-0 rounded-md border border-border text-sm" />
        <div className="min-w-0">
          <p className="line-clamp-2 text-meta font-semibold text-foreground-soft">{o.entreprise.nom}</p>
          {o.domainesNoms.length > 0 && <p className="truncate text-meta text-muted-foreground">{o.domainesNoms.join(', ')}</p>}
        </div>
      </div>

      <h3 className="line-clamp-2 text-ui leading-[1.3] font-bold">
        {/* Le lien couvre toute la carte ; le cœur reste au-dessus. */}
        <Lien to={ROUTES.offre(o.id)} className="text-foreground no-underline group-hover:text-primary group-hover:underline after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring">
          {o.titre}
        </Lien>
      </h3>

      <div className="flex flex-wrap gap-1.5">
        <Badge variant="blue">{contrat(o)}</Badge>
        <Badge variant="gray">{t(`emploi.modes.${o.mode}`)}</Badge>
      </div>

      <ul className="flex flex-col gap-1.5 text-meta">
        <li className="flex min-w-0 items-start gap-2 text-muted-foreground">
          <MapPin aria-hidden className="mt-px size-4 shrink-0" />
          <span className="min-w-0 break-words">{lieu(o)}</span>
        </li>
        <li className="flex min-w-0 items-start gap-2">
          <Banknote aria-hidden className={cn('mt-px size-4 shrink-0', montant ? 'text-success' : 'text-muted-foreground')} />
          <span className={cn('min-w-0 break-words', montant ? 'font-bold text-success' : 'font-semibold text-foreground-soft')}>{salaire(o.salaireMin, o.salaireMax)}</span>
        </li>
      </ul>

      {o.competences.length > 0 && <p className="line-clamp-2 text-meta text-muted-foreground">{o.competences.join(' · ')}</p>}

      <p className={cn('mt-auto flex items-center gap-2 border-t border-secondary pt-3 text-meta', o.etat === 'bientot' ? 'font-semibold text-warning-strong' : 'text-muted-foreground')}>
        <CalendarClock aria-hidden className="size-4 shrink-0" />
        <span className="truncate">
          <LimiteOffre offre={o} />
        </span>
      </p>
    </article>
  )
}
