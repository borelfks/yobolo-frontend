import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/shadcn/button'
import type { Etablissement } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { lienSiteWeb, lienTelephone, lienWhatsApp } from '@/shared/utils/liens'
import { Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'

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
