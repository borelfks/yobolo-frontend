import { ChevronDown, ExternalLink, List, LogOut, Shield } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ConfirmerDeconnexion } from '@/shared/blocs/ConfirmerDeconnexion'
import { ROUTES } from '@/shared/utils/routes'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import { ADRESSE_SITE } from './navigation'
import { imageParDefaut } from '@/shared/utils/photos'

type Moi = { nom: string; prenom: string; photo?: string; role: 'super' | 'admin' }

/** Le bouton du compte (initiales, prénom) et son menu (planche 1.4 « Menu du compte ouvert »). */
export function MenuCompte({ moi, mobile }: { moi: Moi; mobile: boolean }) {
  const { t } = useTranslation('admin-cadre')
  const navigate = useNavigate()
  const { signOut } = useSession()
  // « Se déconnecter » demande confirmation (2026-12-28).
  const [confirmer, setConfirmer] = useState(false)
  const role = t(`roles.${moi.role}`)
  // La déconnexion du site : retour à la connexion, commune à tous les comptes.
  const sortir = () => {
    signOut()
    toast(t('compte.deconnecte'))
    void navigate({ href: ROUTES.signIn })
  }
  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('compte.aria', { nom: moi.nom, role })}
        className={
          mobile
            ? 'grid size-[42px] cursor-pointer place-items-center rounded-full border border-transparent outline-none focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:border-primary data-[state=open]:bg-primary-wash'
            : 'flex h-11 cursor-pointer items-center gap-2 rounded-full border border-border bg-card py-0 pr-2.5 pl-1 text-foreground outline-none focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:border-primary data-[state=open]:bg-primary-wash'
        }
      >
        <Photo src={moi.photo} taille="petite" />
        {!mobile && (
          <>
            <span className="text-sm font-bold">{moi.prenom}</span>
            <ChevronDown className="size-4" aria-hidden />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} aria-label={t('compte.menu')} className="w-[300px] rounded-xl p-2.5 shadow-account">
        <div className="flex items-center gap-3 px-1.5 pt-1.5 pb-3">
          <Photo src={moi.photo} taille="grande" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-ui">{moi.nom}</b>
            <span className="text-xs text-muted-foreground">{role}</span>
          </span>
        </div>
        <DropdownMenuItem asChild className="mx-1 mb-2 h-9 min-h-9 justify-center rounded-full border border-primary font-bold text-primary focus:bg-primary-soft focus:text-primary">
          <Link to="/admin/parametres/{-$onglet}">{t('compte.voir')}</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="mx-1" />
        <DropdownMenuItem asChild className="min-h-11 gap-3 rounded-md px-3 text-foreground">
          <Link to="/admin/parametres/{-$onglet}" params={{ onglet: 'securite' }}>
            <Shield className="size-5 text-muted-foreground" aria-hidden />
            {t('compte.securite')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-11 gap-3 rounded-md px-3 text-foreground">
          <Link to="/admin/parametres/{-$onglet}" params={{ onglet: 'journal' }}>
            <List className="size-5 text-muted-foreground" aria-hidden />
            {t('compte.journal')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-11 gap-3 rounded-md px-3 text-foreground">
          <a href={ADRESSE_SITE || '/'} target="_blank" rel="noreferrer">
            <ExternalLink className="size-5 text-muted-foreground" aria-hidden />
            {t('compte.site')}
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="mx-1" />
        <DropdownMenuItem onSelect={() => setConfirmer(true)} className="min-h-11 gap-3 rounded-md px-3 text-destructive-hover focus:text-destructive-hover">
          <LogOut className="size-5" aria-hidden />
          {t('compte.deconnexion')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <ConfirmerDeconnexion ouverte={confirmer} onFermer={() => setConfirmer(false)} onConfirmer={sortir} />
    </>
  )
}

/** La photo du membre de l'équipe ; sans photo, la silhouette par défaut. */
function Photo({ src, taille }: { src?: string; taille: 'petite' | 'grande' }) {
  return <img src={src || imageParDefaut('personne')} alt="" aria-hidden className={taille === 'petite' ? 'size-[34px] flex-none rounded-full object-cover' : 'size-14 flex-none rounded-full object-cover'} />
}
