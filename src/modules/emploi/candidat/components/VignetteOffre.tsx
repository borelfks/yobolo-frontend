import { useTranslation } from 'react-i18next'
import type { OffreResumee } from '@/data/hooks'
import { CoeurFavori } from '@/modules/ecole/etablissements/components/Bases'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Lien } from '@/shared/ui/Lien'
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
 * La vignette d'une offre (canevas « Emploi : les offres ») : la carte d'une
 * école, sans photo : logo (initiales) de l'entreprise, cœur, poste,
 * entreprise, lieu et mode, salaire en vert, compétences, puis le contrat et
 * la date limite. Toute la carte mène à l'offre.
 */
export function VignetteOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation()
  const { contrat, salaire, lieu } = useLibellesEmploi()
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-card-hover motion-reduce:transition-none">
      <CoeurFavori id={o.id} kind="offre" className="absolute top-2 right-2 z-10" />
      <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} className="mt-3.5 ml-3.5 size-14 rounded-md border-2 border-card text-base shadow-raised" />
      <div className="flex flex-1 flex-col gap-1 px-3.5 pt-2 pb-3.5">
        <h3 className="text-ui leading-[1.3] font-bold max-sm:line-clamp-2">
          {/* Le lien couvre toute la carte ; le cœur reste au-dessus. */}
          <Lien to={ROUTES.offre(o.id)} className="text-foreground no-underline group-hover:text-primary group-hover:underline after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring">
            {o.titre}
          </Lien>
        </h3>
        <span className="text-meta text-muted-foreground">{[o.entreprise.nom, o.domainesNoms.join(', ')].filter(Boolean).join(' · ')}</span>
        <span className="text-meta text-muted-foreground">
          {lieu(o)} · {t(`emploi.modes.${o.mode}`)}
        </span>
        <span className="text-sm font-bold text-success">{salaire(o.salaireMin, o.salaireMax)}</span>
        {o.competences.length > 0 && <span className="text-meta text-muted-foreground max-sm:truncate">{o.competences.join(' · ')}</span>}
        <span className="mt-auto border-t border-secondary pt-2 text-meta text-muted-foreground">
          <b className="text-foreground">{contrat(o)}</b> · <LimiteOffre offre={o} />
        </span>
      </div>
    </article>
  )
}
