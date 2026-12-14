import { useTranslation } from 'react-i18next'
import { Building2, MapPin, MessagesSquare, MonitorPlay, Package, Presentation } from 'lucide-react'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import type { ModeIntervention, ServiceConsultant } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { MODES_INTERVENTION } from '@/shared/utils/consultation'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'

/** La photo ronde d'un consultant ; sans photo, sa silhouette selon sa civilité. */
export function PhotoConsultant({ src, nom, civilite, className }: { src?: string; nom: string; civilite?: string; className?: string }) {
  return (
    <Avatar className={cn('size-12 shrink-0', className)} title={nom}>
      {src && <AvatarImage src={src} alt="" className="object-cover" />}
      <AvatarFallback>
        <ImageParDefaut civilite={civilite} />
      </AvatarFallback>
    </Avatar>
  )
}

const ICONE_MODE = { enLigne: MonitorPlay, presentiel: MapPin, surSite: Building2 } as const

/** Les modes d'intervention, avec leur icône : « En ligne · En présentiel · Sur site ». */
export function ModesIntervention({ modes, className }: { modes: ModeIntervention[]; className?: string }) {
  const { t } = useTranslation()
  return (
    <span className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted-foreground', className)}>
      {MODES_INTERVENTION.filter((m) => modes.includes(m)).map((m) => {
        const Icone = ICONE_MODE[m]
        return (
          <span key={m} className="inline-flex items-center gap-1">
            <Icone className="size-4" aria-hidden />
            {t(`consultation.modesCourts.${m}`)}
          </span>
        )
      })}
    </span>
  )
}

const ICONE_TYPE = { consultation: MessagesSquare, formation: Presentation, pack: Package } as const
const COULEUR_TYPE = { consultation: 'text-primary-strong', formation: 'text-tone-violet', pack: 'text-success' } as const

/** Le type d'un service, avec son icône : « Audit / Contrôle », « Séminaire », « Pack ». */
export function TypeService({ s }: { s: Pick<ServiceConsultant, 'type' | 'format' | 'prestation'> }) {
  const { type } = useTextesService()
  const Icone = ICONE_TYPE[s.type]
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-meta font-bold', COULEUR_TYPE[s.type])}>
      <Icone className="size-4" aria-hidden />
      {type(s)}
    </span>
  )
}

/** Le pavé d'un service (vignette d'une formation, ligne de « Mes services ») : son icône sur sa couleur. */
export function PaveService({ type, className }: { type: ServiceConsultant['type']; className?: string }) {
  const Icone = ICONE_TYPE[type]
  return (
    <span aria-hidden className={cn('grid size-12 shrink-0 place-items-center rounded-lg', type === 'formation' ? 'bg-tone-violet-soft text-tone-violet' : type === 'pack' ? 'bg-success-soft text-success' : 'bg-primary-wash text-primary', className)}>
      <Icone className="size-6" />
    </span>
  )
}
