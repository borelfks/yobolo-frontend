import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CircleCheck, Phone } from 'lucide-react'
import { LogoMarque } from '@/shared/blocs/LogoMarque'
import { Button } from '@/shared/shadcn/button'
import type { AutoEcole } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { lienCarte, lienDuPoint, lienSiteWeb, lienTelephone, lienWhatsApp } from '@/shared/utils/liens'
import type { VisibiliteFiche } from '@/modules/ecole/etablissements/hooks/useVisibilite'
import { Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'

/** Une liste à coches vertes (« Pourquoi nous choisir ? », « Ce que comprend le tarif »). */
export function ListeCoches({ elements, className }: { elements: ReactNode[]; className?: string }) {
  return (
    <ul className={className ?? 'flex flex-col gap-2.5'}>
      {elements.map((e, i) => (
        <li key={i} className="flex items-start gap-2.5 text-sm text-foreground-soft">
          <CircleCheck className="mt-px size-[18px] shrink-0 fill-success text-white" aria-hidden />
          {e}
        </li>
      ))}
    </ul>
  )
}

/**
 * « Contact & accès » : adresse, téléphones, e-mail, site, puis Appeler et
 * WhatsApp (s'il l'a coché) ou Voir sur la carte. Suit ce que l'auto-école
 * montre (Paramètres › Préférences) ; pas de boutons dans l'aperçu de sa propre page.
 */
export function ContactAutoEcole({ a, visible, apercu = false }: { a: AutoEcole; visible: VisibiliteFiche; apercu?: boolean }) {
  const { t } = useTranslation('driving-schools')
  if (!visible.contacts && !visible.adresse) return null
  const adresse = [a.adresse, a.quartier, a.ville].filter(Boolean).join(', ')
  const whatsapp = visible.contacts && a.whatsapp !== false
  const carte = a.position ? lienDuPoint(a.position) : lienCarte(a.adresse, a.quartier, a.ville)
  return (
    <Carte id="contact" className="min-w-0 scroll-mt-24 gap-2.5 p-4">
      <TitreCarte className="text-base">{t('profile.overview.contactTitle')}</TitreCarte>
      {visible.adresse && <p className="text-sm [overflow-wrap:anywhere] text-foreground-soft">{adresse}</p>}
      {visible.contacts && (
        <>
          <p className="text-sm [overflow-wrap:anywhere] text-foreground-soft">{a.telephone}</p>
          {a.autresTelephones?.map((n) => (
            <p key={n} className="text-sm [overflow-wrap:anywhere] text-foreground-soft">
              {n}
            </p>
          ))}
          <p className="text-sm [overflow-wrap:anywhere] text-foreground-soft">{a.email}</p>
        </>
      )}
      {a.site && (
        <a href={lienSiteWeb(a.site)} target="_blank" rel="noreferrer" className="text-sm font-semibold [overflow-wrap:anywhere] text-primary no-underline hover:underline">
          {a.site}
        </a>
      )}
      {!apercu && (
        <div className={cn('grid gap-2', (visible.contacts ? 1 : 0) + (whatsapp || visible.adresse ? 1 : 0) === 2 && 'grid-cols-2')}>
          {visible.contacts && (
            <Button asChild className="px-3">
              <a href={lienTelephone(a.telephone)}>
                <Phone aria-hidden />
                {t('profile.fiche.appeler')}
              </a>
            </Button>
          )}
          {whatsapp ? (
            <Button asChild variant="secondary" className="px-3">
              <a href={lienWhatsApp(a.telephone)} target="_blank" rel="noreferrer">
                <LogoMarque marque="whatsapp" />
                {t('profile.fiche.whatsapp')}
              </a>
            </Button>
          ) : (
            visible.adresse && (
              <Button asChild variant="secondary" className="px-3">
                <a href={carte} target="_blank" rel="noreferrer">
                  {t('profile.overview.seeOnMap')}
                </a>
              </Button>
            )
          )}
        </div>
      )}
    </Carte>
  )
}

/** « Pourquoi nous choisir ? » : les atouts saisis par l'auto-école, cochés en vert ; rien s'il n'y en a pas. */
export function PourquoiNousChoisir({ atouts }: { atouts: string[] }) {
  const { t } = useTranslation('driving-schools')
  if (atouts.length === 0) return null
  return (
    <Carte className="gap-3 p-4">
      <TitreCarte className="text-base">{t('profile.why.title')}</TitreCarte>
      <ListeCoches elements={atouts} />
    </Carte>
  )
}
