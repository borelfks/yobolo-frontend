import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Award, CircleCheck, Clock, Users } from 'lucide-react'
import { ModesIntervention, PaveService, TypeService } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import type { ServiceConsultant } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { fcfa } from '@/shared/utils/format'

/**
 * Un service tel que le client le lit (page publique › Services & Tarifs, et
 * « Mes services » du consultant) : son type, son prix selon la tarification,
 * son titre et sa description, ce que comprend un pack (plus de livrables
 * pour une consultation, 2026-12-23 : absents des images du client), le
 * forfait de plusieurs séances, la durée et les modes ; `action` à droite.
 */
export function CarteService({
  s,
  action,
  className,
  sansPrix = false,
  principal = false,
}: {
  s: ServiceConsultant
  action?: ReactNode
  className?: string
  /** La page d'une formation : le prix est celui d'une place de chaque session (le prix pour le groupe est dans « Pour votre équipe »). */ sansPrix?: boolean
  /** Le titre est celui de la page (`h1`). */ principal?: boolean
}) {
  const { t } = useTranslation('consultation', { keyPrefix: 'service' })
  const { t: tv } = useTranslation('consultation', { keyPrefix: 'vignette' })
  const { prix, dureeDe } = useTextesService()
  const pack = s.type === 'pack'
  return (
    <article className={cn('flex flex-col gap-2.5 rounded-lg border p-4', pack ? 'border-primary-tint bg-primary-wash' : 'border-border bg-card', className)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <TypeService s={s} />
        {!sansPrix && <b className="text-base font-extrabold text-foreground">{prix(s)}</b>}
      </div>
      {principal ? <h1 className="text-xl font-extrabold break-words text-foreground">{s.titre}</h1> : <h3 className="text-base font-extrabold break-words text-foreground">{s.titre}</h3>}
      <p className="text-sm break-words text-muted-foreground">{s.description}</p>
      {pack && s.livrables && s.livrables.length > 0 && (
        <div className="flex flex-col gap-1">
          <b className="text-meta text-foreground">{t('contenu')}</b>
          <ul className="flex flex-col gap-1">
            {s.livrables.map((l) => (
              <li key={l} className="flex items-start gap-1.5 text-sm break-words text-foreground-soft">
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                {l}
              </li>
            ))}
          </ul>
        </div>
      )}
      {s.forfait && s.tarif !== undefined && <p className="rounded-md bg-success-soft px-3 py-2 text-sm font-semibold text-success">{t('forfaitSeances', { seances: s.forfait.seances, prix: fcfa(s.forfait.prix), avant: fcfa(s.tarif * s.forfait.seances) })}</p>}
      <div className={cn('mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-2.5', pack ? 'border-primary-tint' : 'border-border')}>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden />
            {dureeDe(s)}
          </span>
          {s.participants && (
            <span className="flex items-center gap-1.5">
              <Users className="size-4" aria-hidden />
              {tv('participants', { count: s.participants })}
            </span>
          )}
          {s.attestation && (
            <span className="flex items-center gap-1.5">
              <Award className="size-4" aria-hidden />
              {t('attestation')}
            </span>
          )}
          <ModesIntervention modes={s.modes} />
        </span>
        {action}
      </div>
    </article>
  )
}

/**
 * Un service sur une ligne (page publique › Services & Tarifs, comme l'image du
 * client, 2026-12-23) : son icône, son type, son titre et sa description (ce
 * que comprend un pack et le forfait de séances dessous), sa durée, « À partir
 * de » et son prix, puis `action` ; en bas, sous un trait, les participants,
 * l'attestation et les modes.
 * Sur téléphone, la durée, le prix et l'action passent sous le texte.
 */
export function LigneService({ s, action }: { s: ServiceConsultant; action?: ReactNode }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'service' })
  const { t: tv } = useTranslation('consultation', { keyPrefix: 'vignette' })
  const { prix, prixSeul, dureeDe, type } = useTextesService()
  const pack = s.type === 'pack'
  const seul = prixSeul(s)
  return (
    <article className={cn('flex flex-col gap-3 rounded-lg border p-3.5', pack ? 'border-primary-tint bg-primary-wash' : 'border-border bg-card')}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 gap-3.5">
          <PaveService type={s.type} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {/* Le type en texte seul : son icône est dans le pavé à gauche. */}
            <span className="text-meta font-bold text-muted-foreground">{type(s)}</span>
            <h3 className="text-base leading-snug font-extrabold break-words text-foreground">{s.titre}</h3>
            <p className="text-meta break-words text-muted-foreground">{s.description}</p>
            {pack && s.livrables && s.livrables.length > 0 && (
              <ul aria-label={t('contenu')} className="flex flex-wrap gap-x-3 gap-y-0.5">
                {s.livrables.map((l) => (
                  <li key={l} className="flex items-center gap-1 text-meta break-words text-foreground-soft">
                    <CircleCheck className="size-3.5 shrink-0 text-success" aria-hidden />
                    {l}
                  </li>
                ))}
              </ul>
            )}
            {s.forfait && s.tarif !== undefined && <p className="text-meta font-semibold text-success">{t('forfaitSeances', { seances: s.forfait.seances, prix: fcfa(s.forfait.prix), avant: fcfa(s.tarif * s.forfait.seances) })}</p>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 sm:contents">
          <span className="flex shrink-0 items-center gap-1.5 text-sm text-foreground-soft sm:w-24">
            <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            {dureeDe(s)}
          </span>
          <span className="flex min-w-0 flex-1 flex-col rounded-md bg-primary-wash px-3 py-1.5 sm:w-44 sm:flex-none">
            {seul && <span className="text-legende text-muted-foreground">{t('aPartirDe')}</span>}
            <b className="text-sm font-extrabold text-foreground">{seul ?? prix(s)}</b>
          </span>
          {/* Sur téléphone, le bouton sur toute la largeur, sous la durée et le prix. */}
          {action && <span className="flex shrink-0 max-sm:basis-full max-sm:*:w-full sm:w-36 sm:justify-end">{action}</span>}
        </div>
      </div>
      {/* En bas, sous un trait : les participants, l'attestation et les modes (demande du 2026-12-23). */}
      <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2.5 text-meta text-muted-foreground', pack ? 'border-primary-tint' : 'border-border')}>
        {s.participants && (
          <span className="flex items-center gap-1.5">
            <Users className="size-4" aria-hidden />
            {tv('participants', { count: s.participants })}
          </span>
        )}
        {s.attestation && (
          <span className="flex items-center gap-1.5">
            <Award className="size-4" aria-hidden />
            {t('attestation')}
          </span>
        )}
        <ModesIntervention modes={s.modes} />
      </div>
    </article>
  )
}
