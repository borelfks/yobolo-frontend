import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Globe, Mail, Phone, PhoneCall, type LucideIcon } from 'lucide-react'
import { LogoMarque } from '@/shared/blocs/LogoMarque'
import { Button } from '@/shared/shadcn/button'
import type { Etablissement } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { lienSiteWeb, lienTelephone, lienWhatsApp } from '@/shared/utils/liens'
import { BoutonFavori, Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { BoutonPartager } from '@/modules/ecole/etablissements/components/fiche/Fiche'

/** Une coordonnée de la carte de contact : son icône, puis le texte (qui passe à la ligne s'il est long). */
export function Coordonnee({ icone: Icone, children }: { icone: LucideIcon; children: ReactNode }) {
  return (
    <p className="flex min-w-0 items-start gap-2.5 text-sm [overflow-wrap:anywhere] text-foreground-soft">
      <Icone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0">{children}</span>
    </p>
  )
}

/**
 * La carte « Contacter l’établissement » : téléphones, e-mail, site web (une
 * icône chacun), Appeler et WhatsApp (s'il l'a coché) ; sans les boutons dans
 * l'aperçu de sa propre page. `favori` : « Ajouter aux favoris » et « Partager » en bas (Aperçu
 * de la fiche : une seule carte d'actions, sans doublon, 2026-12-21) ;
 * `contacts` faux (l'école les cache) : seulement le favori.
 */
export function ContactEtablissement({ e, apercu = false, favori = false, contacts = true }: { e: Etablissement; apercu?: boolean; favori?: boolean; contacts?: boolean }) {
  const { t } = useTranslation('schools')
  return (
    <Carte className="@container min-w-0 gap-2.5 p-4">
      {contacts && (
        <>
          <TitreCarte className="flex items-center gap-2 text-base">
            <PhoneCall className="size-5 shrink-0 text-primary" aria-hidden />
            {t('fiche.aside.contacter')}
          </TitreCarte>
          <Coordonnee icone={Phone}>{[e.telephone, ...(e.autresTelephones ?? [])].join(' · ')}</Coordonnee>
          <Coordonnee icone={Mail}>{e.email}</Coordonnee>
          {e.siteWeb && (
            <Coordonnee icone={Globe}>
              <a href={lienSiteWeb(e.siteWeb)} target="_blank" rel="noreferrer" className="font-semibold text-primary no-underline hover:underline">
                {e.siteWeb}
              </a>
            </Coordonnee>
          )}
          {!apercu && (
            // WhatsApp seulement si l'école a coché que son numéro principal l'est aussi.
            <div className={cn('mt-1 grid gap-2', e.whatsapp !== false && '@[16rem]:grid-cols-2')}>
              <Button asChild className="px-3">
                <a href={lienTelephone(e.telephone)}>
                  <Phone aria-hidden />
                  {t('fiche.aside.appeler')}
                </a>
              </Button>
              {e.whatsapp !== false && (
                <Button asChild variant="secondary" className="px-3">
                  <a href={lienWhatsApp(e.telephone)} target="_blank" rel="noreferrer">
                    <LogoMarque marque="whatsapp" />
                    {t('fiche.aside.whatsapp')}
                  </a>
                </Button>
              )}
            </div>
          )}
        </>
      )}
      {favori && !apercu && (
        // Côte à côte quand la carte est assez large (Aperçu) ; l'un sous l'autre dans une colonne étroite.
        <div className={cn('grid gap-2 @xs:grid-cols-[minmax(0,1fr)_auto]', contacts && 'mt-1')}>
          <BoutonFavori id={e.id} kind="etablissement" className="w-full px-3" />
          <BoutonPartager titre={e.nom} className="w-full" />
        </div>
      )}
    </Carte>
  )
}
