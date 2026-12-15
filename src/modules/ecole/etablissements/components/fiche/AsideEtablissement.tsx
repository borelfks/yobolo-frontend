import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import type { Etablissement, TypeSlug } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { lienSiteWeb, lienTelephone, lienWhatsApp } from '@/shared/utils/liens'
import { ROUTES } from '@/shared/utils/routes'
import { Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import type { EcoleResumee } from '@/modules/ecole/etablissements/schoolListing'

/** La carte « Contacter l’établissement » : téléphones, e-mail, site web, Appeler, WhatsApp (s'il l'a coché) ; sans les boutons dans l'aperçu de sa propre page. */
export function ContactEtablissement({ e, apercu = false }: { e: Etablissement; apercu?: boolean }) {
  const { t } = useTranslation('schools')
  return (
    <Carte className="min-w-0 gap-2.5 p-4">
      <TitreCarte className="text-base">{t('fiche.aside.contacter')}</TitreCarte>
      {/* Un e-mail long passe à la ligne au lieu de sortir de la carte. */}
      <p className="text-sm [overflow-wrap:anywhere] text-foreground-soft">{e.telephone}</p>
      {e.autresTelephones?.map((n) => (
            <p key={n} className="text-sm [overflow-wrap:anywhere] text-foreground-soft">
              {n}
            </p>
          ))}
      <p className="text-sm [overflow-wrap:anywhere] text-foreground-soft">{e.email}</p>
      {e.siteWeb && (
        <a href={lienSiteWeb(e.siteWeb)} target="_blank" rel="noreferrer" className="text-sm font-semibold [overflow-wrap:anywhere] text-primary no-underline hover:underline">
          {e.siteWeb}
        </a>
      )}
      {!apercu && (
        // WhatsApp seulement si l'école a coché que son numéro principal l'est aussi.
        <div className={cn('grid gap-2', e.whatsapp !== false && 'grid-cols-2')}>
          <Button asChild className="px-3">
            <a href={lienTelephone(e.telephone)}>{t('fiche.aside.appeler')}</a>
          </Button>
          {e.whatsapp !== false && (
            <Button asChild variant="secondary" className="px-3">
              <a href={lienWhatsApp(e.telephone)} target="_blank" rel="noreferrer">
                {t('fiche.aside.whatsapp')}
              </a>
            </Button>
          )}
        </div>
      )}
    </Carte>
  )
}

/** « Autres IPES » : trois autres établissements du même type, puis « Voir les 4 IPES → ». */
export function AutresEtablissements({ type, autres, total }: { type: TypeSlug; autres: EcoleResumee[]; total: number }) {
  const { t } = useTranslation('schools')
  return (
    <Carte className="gap-2.5 p-4">
      <TitreCarte className="text-base">{t(`fiche.aside.autres.${type}`)}</TitreCarte>
      {autres.map((x) => (
        <Lien key={x.id} to={x.href} className="group flex gap-2.5 pt-2.5 pb-0.5 text-foreground no-underline">
          <img src={x.image} alt="" className="size-12 flex-none rounded-md object-cover" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-sm leading-[1.3] group-hover:text-primary group-hover:underline">{x.nom}</b>
            <span className="text-xs text-muted-foreground">
              {x.ville}, {x.quartier} · {x.genre === 'centres-linguistiques' ? t('vignette.cours', { count: x.formations.length }) : t('vignette.formations', { count: x.formations.length })}
            </span>
          </span>
        </Lien>
      ))}
      <Lien to={ROUTES.schoolType(type)} className="pt-1.5 text-sm font-bold text-primary no-underline hover:underline">
        {t(`fiche.aside.voirListe.${type}`, { count: total })}
      </Lien>
    </Carte>
  )
}
