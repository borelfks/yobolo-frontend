import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ShieldCheck } from 'lucide-react'
import { useMonEcole } from '@/modules/compte/auth/hooks/useSession'
import { ecoleUrl } from '@/modules/ecole/etablissements/schoolLinks'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { useAccords } from '@/data/hooks'
import { menuPro, type ProNavItem } from './navConfig'
import { NavLaterale } from '@/shared/blocs/MenuLateral'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'

/**
 * Le haut du menu d'un espace (canevas) : le logo, le nom, la ligne d'appoint,
 * un badge (« Établissement vérifié », « En attente de validation »…) et le
 * lien de la page publique s'il y en a une.
 */
export function EnteteMenuPro({ image, defaut, civilite, nom, detail, badge, lien, onNavigate, enTete }: { image?: string; /** Sans image : l'image par défaut de l'espace. */ defaut: 'personne' | 'ecole' | 'entreprise'; civilite?: string; nom: string; detail: string; badge?: ReactNode; lien?: { to: string; label: string }; onNavigate?: () => void; enTete?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-b border-border p-4">
      <div className="flex items-center gap-2.5">
        <Avatar className="size-12 rounded-md border border-border bg-card">
          {image && <AvatarImage src={image} alt="" className="object-cover" />}
          <AvatarFallback className="rounded-md">
            <ImageParDefaut genre={defaut} civilite={civilite} />
          </AvatarFallback>
        </Avatar>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="text-ui text-foreground">{nom}</b>
          <span className="text-xs text-muted-foreground">{detail}</span>
        </span>
        {enTete}
      </div>
      {badge}
      {lien && (
        <Button asChild variant="link" className="self-start">
          <Lien to={lien.to} onClick={onNavigate}>
            {lien.label}
          </Lien>
        </Button>
      )}
    </div>
  )
}

/** Les rubriques d'un menu d'espace (`NavLaterale`, le même menu que « Mon compte »), soulignées à gauche quand elles sont ouvertes. */
export function NavPro({ items, onNavigate }: { items: ProNavItem[]; onNavigate?: () => void }) {
  const { t } = useTranslation('layout')
  return (
    <NavLaterale
      ariaLabel={t('pro.navAria')}
      onNavigate={onNavigate}
      liens={items.map((i) => ({ cle: i.labelKey, vers: i.to, libelle: t(i.labelKey), icone: i.icon, end: i.end, compteur: i.compteur, enfants: i.children?.map((c) => ({ vers: c.to, libelle: t(c.labelKey) })) }))}
    />
  )
}

/**
 * Le menu de l'espace professionnel (canevas) : l'établissement (logo, nom,
 * type et ville, « Établissement vérifié », « Voir ma page publique → »), puis
 * les rubriques.
 */
export function MenuPro({ onNavigate, enTete }: { onNavigate?: () => void; /** Le bouton « Fermer » du tiroir (téléphone). */ enTete?: ReactNode }) {
  const { t } = useTranslation('layout')
  const { ecole } = useMonEcole()
  const autoEcole = ecole.type === 'Auto-école'
  // Une auto-école est « Agréée » quand elle a enregistré son agrément (Profil › Agrément & documents).
  const agreee = useAccords(ecole.id).length > 0
  return (
    <>
      <EnteteMenuPro
        image={ecole.vignette ?? ecole.image}
        defaut="ecole"
        nom={ecole.nom}
        detail={`${t('compte.roleEcole', { type: t(`schoolType.${ecole.type}`) })} · ${ecole.ville}`}
        badge={
          (!autoEcole || agreee) && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-success">
              <ShieldCheck className="size-3.5" strokeWidth={2.4} aria-hidden />
              {autoEcole ? t('pro.agreee') : t('pro.verified')}
            </span>
          )
        }
        lien={{ to: ecoleUrl(ecole), label: t('pro.pagePublique') }}
        onNavigate={onNavigate}
        enTete={enTete}
      />
      <NavPro items={menuPro(ecole.type)} onNavigate={onNavigate} />
    </>
  )
}
