import { useState, type ReactNode } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import { toggleVariants } from '@/shared/shadcn/variants'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { ImageParDefaut } from './ImageParDefaut'
import { CadreLateral, NavLaterale, type LienLateral } from './MenuLateral'
import { ConfirmerDeconnexion } from './ConfirmerDeconnexion'
import { LogOut } from 'lucide-react'

export type LienCompte = { cle: string; vers: string; libelle: string; icone: LienLateral['icone']; actif: boolean; /** Allumé seulement sur son adresse exacte. */ end?: boolean; /** Pastille rouge (notifications non lues). */ badge?: number }

/**
 * Le cadre des pages « Mon compte » d'une personne : le même que les espaces
 * pro (`CadreLateral`, demande du 2026-12-15) : sur ordinateur, une carte de
 * 240 px à gauche (photo, nom, rôle, rubriques avec leur icône, « Se
 * déconnecter ») ; sur téléphone, le bouton « ☰ » et la rubrique ouverte, qui
 * ouvrent le menu en tiroir. Il ne connaît ni la session ni les textes : la
 * page lui donne le compte, les liens et « Se déconnecter ».
 */
export function CadreCompte({
  compte,
  titreMenu,
  liens,
  sortie,
  children,
}: {
  compte: { nom: string; photo?: string; role: string; /** Sans photo : la silhouette selon la civilité. */ civilite?: string }
  titreMenu: string
  liens: LienCompte[]
  sortie: { libelle: string; onClick: () => void }
  children: ReactNode
}) {
  const ouvert = liens.find((l) => l.actif)
  // « Se déconnecter » demande confirmation (2026-12-28).
  const [confirmer, setConfirmer] = useState(false)
  return (
    <>
    <CadreLateral
      libelleMenu={titreMenu}
      rubrique={ouvert?.libelle ?? ''}
      haut="top-4"
      principal={false}
      menu={({ onNavigate, enTete }) => (
        <>
          <div className="flex items-center gap-2.5 border-b border-border p-4">
            <Avatar className="size-12">
              {compte.photo && <AvatarImage src={compte.photo} alt="" className="object-cover" />}
              <AvatarFallback>
                <ImageParDefaut civilite={compte.civilite} />
              </AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <b className="text-ui">{compte.nom}</b>
              <span className="text-xs text-muted-foreground">{compte.role}</span>
            </span>
            {enTete}
          </div>
          <NavLaterale
            ariaLabel={titreMenu}
            onNavigate={onNavigate}
            liens={liens.map((l) => ({ cle: l.cle, vers: l.vers, libelle: l.libelle, icone: l.icone, end: l.end, compteur: l.badge, actif: l.actif }))}
            pied={
              <button
                type="button"
                onClick={() => setConfirmer(true)}
                className="flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 border-l-[3px] border-transparent px-4 py-2 text-left text-sm font-semibold text-destructive-hover hover:bg-background"
              >
                <LogOut className="size-[18px] shrink-0" aria-hidden />
                {sortie.libelle}
              </button>
            }
          />
        </>
      )}
    >
      {children}
    </CadreLateral>
    <ConfirmerDeconnexion ouverte={confirmer} onFermer={() => setConfirmer(false)} onConfirmer={sortie.onClick} />
    </>
  )
}

/** Une carte de page « Mon compte » : blanche, bordée, 20 px de marge ; sur téléphone, sur toute la largeur. `danger` : bordure rouge pâle. */
export function CarteCompte({ children, className, danger = false, ...props }: { children: ReactNode; className?: string; danger?: boolean; id?: string; 'aria-labelledby'?: string }) {
  return (
    <section
      className={cn('flex scroll-mt-24 flex-col gap-3.5 border-y bg-card p-5 lg:rounded-lg lg:border', danger ? 'gap-3 border-destructive-line' : 'border-border', className)}
      {...props}
    >
      {children}
    </section>
  )
}

/** L'en-tête d'une page « Mon compte » : titre (24 px, 22 sur téléphone), phrase d'appoint, action à droite (« Tout supprimer », « Tout marquer comme lu »). */
export function EnTeteCompte({ titre, texte, action }: { titre: string; texte?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex flex-col gap-1">
        <h1 className="text-titre-sm font-extrabold tracking-[-0.01em] lg:text-2xl">{titre}</h1>
        {texte && <p className="text-sm text-muted-foreground">{texte}</p>}
      </div>
      {action}
    </div>
  )
}

/** Les puces d'une page « Mon compte » (filtres, ancres) : des liens, celle de la page en cours en vert. Elles défilent sur téléphone. */
export function PucesCompte({ puces, titre }: { puces: { cle: string; vers: string; libelle: string; actif?: boolean }[]; titre: string }) {
  return (
    <nav aria-label={titre} className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] lg:flex-wrap lg:overflow-visible">
      {puces.map((p) => (
        <Lien
          key={p.cle}
          to={p.vers}
          aria-current={p.actif ? 'page' : undefined}
          data-state={p.actif ? 'on' : 'off'}
          className={cn(toggleVariants({ variant: 'outline' }), 'shrink-0 no-underline')}
        >
          {p.libelle}
        </Lien>
      ))}
    </nav>
  )
}

/**
 * Une ligne d'une page « Mon compte » (canevas : Mes favoris, Mes candidatures) :
 * vignette (photo, ou un bloc donné comme un logo), badges, titre, deux lignes
 * d'appoint, puis ses boutons.
 */
export function LigneCompte({ image, badges, titre, sous, details, actions }: { image?: string | ReactNode; badges: ReactNode; titre: string; sous?: string; details?: ReactNode; actions: ReactNode }) {
  const vignette = 'h-[150px] w-full rounded-md lg:h-[100px] lg:w-[140px] lg:flex-none'
  return (
    <article className="flex flex-wrap gap-3.5 border-t border-border py-4">
      {typeof image === 'string' ? <img src={image} alt="" className={cn(vignette, 'object-cover')} /> : image ? <span className={cn(vignette, 'overflow-hidden')}>{image}</span> : <span className={cn(vignette, 'bg-secondary')} aria-hidden />}
      <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1">
        <span className="flex flex-wrap gap-1.5">{badges}</span>
        <b className="text-base leading-snug [overflow-wrap:anywhere]">{titre}</b>
        {sous && <span className="text-meta text-muted-foreground">{sous}</span>}
        {details && <span className="text-meta text-foreground-soft">{details}</span>}
        <span className="mt-1.5 flex flex-wrap gap-2">{actions}</span>
      </div>
    </article>
  )
}

/** L'astuce sous une liste « Mon compte », sur fond bleu pâle : un mot en gras, puis le conseil. */
export function AstuceCompte({ titre, texte }: { titre: string; texte: string }) {
  return (
    <p className="flex gap-2.5 rounded-md bg-primary-soft px-3.5 py-3 text-sm text-primary-strong">
      <b>{titre}</b>
      <span>{texte}</span>
    </p>
  )
}
