import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BadgeCheck, CircleCheck, Globe, Mail, MapPin, Phone, UserRound } from 'lucide-react'
import { LogoMarque } from '@/shared/blocs/LogoMarque'
import { Button } from '@/shared/shadcn/button'
import type { AutoEcole, FavoriteKind } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { lienSiteWeb, lienTelephone, lienWhatsApp } from '@/shared/utils/liens'
import { CarteLieu } from '@/shared/blocs/CarteLieu'
import type { VisibiliteFiche } from '@/modules/ecole/etablissements/hooks/useVisibilite'
import { BoutonFavori, Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { BoutonPartager } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { Coordonnee } from '@/modules/ecole/etablissements/components/fiche/AsideEtablissement'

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
 * « Contact & accès » (maquette, page 35) : téléphones, e-mail, site, adresse
 * (une icône chacun), Appeler et WhatsApp (s'il l'a coché), puis la carte
 * (point exact choisi, sinon le quartier) et, en bas, « Ajouter aux favoris »
 * et « Partager » (plus de boutons dans l'en-tête, comme un établissement).
 * Suit ce que l'auto-école montre (Paramètres › Préférences) ; pas de boutons
 * dans l'aperçu de sa propre page.
 */
export function ContactAutoEcole({ a, visible, apercu = false, favori }: { a: AutoEcole; visible: VisibiliteFiche; apercu?: boolean; /** Ce qu'on garde en favori et partage (la page d'un permis) ; sinon l'auto-école. */ favori?: { id: string; kind: FavoriteKind; titre: string } }) {
  const { t } = useTranslation('driving-schools')
  const adresse = [a.adresse, a.lieuDit && !a.adresse?.includes(a.lieuDit) ? a.lieuDit : undefined, `${a.quartier}, ${a.ville}`].filter(Boolean).join(' — ')
  const whatsapp = visible.contacts && a.whatsapp !== false
  if (!visible.contacts && !visible.adresse && apercu) return null
  return (
    <Carte id="contact" className="@container min-w-0 scroll-mt-24 gap-2.5 p-4">
      {(visible.contacts || visible.adresse) && (
        <TitreCarte className="flex items-center gap-2 text-base">
          <UserRound className="size-5 shrink-0 text-primary" aria-hidden />
          {t('profile.overview.contactTitle')}
        </TitreCarte>
      )}
      {visible.contacts && (
        <>
          <Coordonnee icone={Phone}>{[a.telephone, ...(a.autresTelephones ?? [])].join(' · ')}</Coordonnee>
          <Coordonnee icone={Mail}>{a.email}</Coordonnee>
        </>
      )}
      {a.site && (
        <Coordonnee icone={Globe}>
          <a href={lienSiteWeb(a.site)} target="_blank" rel="noreferrer" className="font-semibold text-primary no-underline hover:underline">
            {a.site}
          </a>
        </Coordonnee>
      )}
      {visible.adresse && <Coordonnee icone={MapPin}>{adresse}</Coordonnee>}
      {!apercu && visible.contacts && (
        <div className={cn('mt-1 grid gap-2', whatsapp && '@[16rem]:grid-cols-2')}>
          <Button asChild className="px-3">
            <a href={lienTelephone(a.telephone)}>
              <Phone aria-hidden />
              {t('profile.fiche.appeler')}
            </a>
          </Button>
          {whatsapp && (
            <Button asChild variant="secondary" className="px-3">
              <a href={lienWhatsApp(a.telephone)} target="_blank" rel="noreferrer">
                <LogoMarque marque="whatsapp" />
                {t('profile.fiche.whatsapp')}
              </a>
            </Button>
          )}
        </div>
      )}
      {/* La carte, si l'auto-école montre son adresse (avant : la carte « Plan d’accès » de l'Aperçu). */}
      {visible.adresse && <CarteLieu quartier={a.quartier} ville={a.ville} position={a.position} lieu={`${a.sigle || a.nom}, ${a.quartier}, ${a.ville}`} lien={!apercu} />}
      {!apercu && (
        <div className={cn('grid gap-2 @xs:grid-cols-[minmax(0,1fr)_auto]', (visible.contacts || visible.adresse) && 'mt-1')}>
          <BoutonFavori id={favori?.id ?? a.id} kind={favori?.kind ?? 'auto-ecole'} className="w-full px-3" />
          <BoutonPartager titre={favori?.titre ?? a.nom} className="w-full" />
        </div>
      )}
    </Carte>
  )
}

/**
 * « Pourquoi nous choisir ? » : les atouts saisis par l'auto-école, cochés en
 * vert ; rien s'il n'y en a pas. `large` : dans l'Aperçu, sur deux colonnes
 * (maquette, page 35) ; sinon dans la colonne de droite.
 */
export function PourquoiNousChoisir({ atouts, large = false }: { atouts: string[]; large?: boolean }) {
  const { t } = useTranslation('driving-schools')
  if (atouts.length === 0) return null
  return (
    <Carte className={cn('min-w-0 gap-3', !large && 'p-4')}>
      <TitreCarte className={cn('flex items-center gap-2', !large && 'text-base')}>
        <BadgeCheck className="size-5 shrink-0 text-primary" aria-hidden />
        {t('profile.why.title')}
      </TitreCarte>
      <ListeCoches elements={atouts} className={large ? 'grid gap-x-6 gap-y-2.5 sm:grid-cols-2' : undefined} />
    </Carte>
  )
}
