import { useTranslation } from 'react-i18next'
import { ExternalLink, MapPin } from 'lucide-react'
import type { OffreResumee } from '@/data/hooks'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Badge } from '@/shared/shadcn/badge'
import { Lien } from '@/shared/ui/Lien'
import { ICONE_CONTRAT } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Une offre sur la page d'une entreprise (image du client « Offres en cours ») :
 * l'icône de son type, le poste, le lieu, le type seul en étiquette (« Emploi »,
 * sans contrat ni durée, comme l'image), « Voir l’offre ».
 */
export function CarteOffreEntreprise({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'pageEntreprise' })
  const { t: tc } = useTranslation()
  const { lieu } = useLibellesEmploi()
  const Icone = ICONE_CONTRAT[o.contrat]
  return (
    <article className="flex min-w-0 gap-3 rounded-lg border border-border bg-card p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-md border border-border text-muted-foreground">
        <Icone className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
          <h3 className="min-w-0 flex-1 text-ui leading-[1.3] font-bold [overflow-wrap:anywhere] text-foreground">{o.titre}</h3>
          <Badge variant={o.contrat === 'Apprentissage' ? 'amber' : o.contrat === 'Stage' ? 'green' : 'blue'}>{tc(`emploi.contrats.${o.contrat}`)}</Badge>
        </div>
        <span className="flex items-center gap-1.5 text-meta text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          {lieu(o)}
        </span>
        <Lien to={ROUTES.offre(o.id)} className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-primary no-underline hover:underline" aria-label={t('voirOffreAria', { offre: o.titre })}>
          {t('voirOffre')}
          <ExternalLink className="size-3.5" aria-hidden />
        </Lien>
      </div>
    </article>
  )
}
