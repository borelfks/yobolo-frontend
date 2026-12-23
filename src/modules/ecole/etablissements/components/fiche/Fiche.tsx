import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Eye, Image as ImageIcon, Images, Play, Send, type LucideIcon } from 'lucide-react'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Skeleton } from '@/shared/shadcn/skeleton'
import { tabTriggerClasses } from '@/shared/shadcn/tabs'
import { SkeletonText, SkeletonZone } from '@/shared/blocs/Squelettes'
import { Lien } from '@/shared/ui/Lien'
import { LienActif } from '@/shared/ui/LienActif'
import { cn } from '@/shared/utils/cn'
import { partager } from '@/shared/utils/liens'
import { ROUTES } from '@/shared/utils/routes'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { loadSession } from '@/shared/utils/storage'

/** Un onglet de fiche (un segment de l'adresse ; `fin` : actif sur son adresse exacte seulement ; `icone` : devant le nom, maquette « Fiche IPC »). */
/** Un onglet d'une fiche ; `desactive` : montré, mais pas cliquable (en rouge grisé, « Frais & paiement » d'une formation). */
export type OngletFiche = { to: string; label: string; fin?: boolean; icone?: LucideIcon; desactive?: boolean }

/**
 * L'en-tête d'une fiche (établissement, auto-école) : photo de couverture,
 * logo qui la chevauche, nom, sous-titre, badges et chiffres, boutons, puis
 * les onglets (dans l'adresse), soulignés en bleu.
 */
export function EnteteFiche({
  couverture,
  logo,
  logoAlt,
  nom,
  sousTitre,
  meta,
  actions,
  onglets = [],
  rond = false,
  civilite,
  entreprise = false,
}: {
  couverture?: string
  logo?: string
  logoAlt: string
  nom: string
  sousTitre: string
  meta: ReactNode
  actions?: ReactNode
  /** Sans onglets (la page d'une entreprise) : pas de barre d'onglets. */ onglets?: OngletFiche[]
  /** Une personne (consultant) : la photo ronde ; sans photo, sa silhouette selon sa civilité. */ rond?: boolean
  civilite?: string
  /** Une entreprise : sans logo, le pictogramme d'une entreprise. */ entreprise?: boolean
}) {
  return (
    <section className="flex flex-col overflow-hidden border-y border-border bg-card sm:rounded-lg sm:border">
      {/* Sans photo de couverture (un consultant) : une bande de couleur unie. */}
      {couverture ? <img src={couverture} alt="" className="h-[130px] w-full bg-border object-cover sm:h-[200px]" /> : <div aria-hidden className="h-[96px] w-full bg-primary-tint sm:h-[140px]" />}
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3 px-5">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2">
          <LogoEcole
            src={logo}
            nom={nom}
            alt={logoAlt}
            genre={rond ? 'personne' : entreprise ? 'entreprise' : 'ecole'}
            civilite={civilite}
            className={cn('-mt-10 size-20 rounded-lg border-[3px] border-card text-2xl shadow-raised sm:-mt-14 sm:size-[104px]', rond && 'rounded-full')}
          />
          <h1 className="text-titre-sm leading-[1.2] font-extrabold tracking-[-0.01em] text-foreground sm:text-titre-md">{nom}</h1>
          <p className="text-sm text-muted-foreground">{sousTitre}</p>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm">{meta}</div>
        </div>
        {actions && <div className="flex flex-wrap gap-2 self-end">{actions}</div>}
      </div>
      {onglets.length > 0 ? <OngletsFiche onglets={onglets} className="mt-3 border-t border-border" /> : <div aria-hidden className="h-5" />}
    </section>
  )
}

/** Les onglets d'une fiche (dans l'adresse), soulignés en bleu, avec leur icône s'ils en ont une. */
export function OngletsFiche({ onglets, className }: { onglets: OngletFiche[]; className?: string }) {
  const { t } = useTranslation('schools')
  return (
    <nav aria-label={t('fiche.ongletsAria')} className={cn('flex gap-6 overflow-x-auto px-5 [scrollbar-width:none] sm:overflow-visible', className)}>
      {onglets.map((o) =>
        o.desactive ? (
          <span key={o.to} aria-disabled="true" className={cn(tabTriggerClasses, 'inline-flex cursor-not-allowed items-center gap-2 text-destructive/55 hover:text-destructive/55')}>
            {o.icone && <o.icone className="size-[18px] shrink-0" aria-hidden />}
            {o.label}
          </span>
        ) : (
          <LienActif key={o.to} to={o.to} end={o.fin} className={cn(tabTriggerClasses, o.icone && 'inline-flex items-center gap-2')}>
            {o.icone && <o.icone className="size-[18px] shrink-0" aria-hidden />}
            {o.label}
          </LienActif>
        ),
      )}
    </nav>
  )
}

/**
 * L'en-tête d'un établissement comme sur la maquette (« Fiche IPC »,
 * 2026-12-21) : une bande bleu nuit avec, à gauche, la photo (la couverture de
 * l'école, décision du 2026-12-21) et son logo qui en déborde (sans bord blanc), le nom (sans badge ni coche, 2026-12-21), une ligne
 * d'informations (note,
 * lieu, type, formations), à droite sa photo de couverture en fondu derrière
 * l'arc jaune ; puis les onglets. Pas de boutons : ils sont dans la carte de
 * contact.
 */
export function EnteteBandeau({
  photo,
  couverture,
  logo,
  logoAlt,
  nom,
  infos,
  onglets,
  etiquette,
  sansLogo = false,
  action,
  actionLogo,
  sansCadre = false,
}: {
  photo: string
  couverture?: string
  logo?: string
  logoAlt: string
  nom: string
  /** Une petite étiquette au-dessus du nom (« Formation », page d'une formation). */
  etiquette?: string
  /** Sans le logo qui déborde de la photo (page d'une formation : la photo est celle de la formation). */
  sansLogo?: boolean
  /** La ligne d'informations (note, lieu, type, formations), chacune avec son icône. */ infos: { cle: string; icone: LucideIcon; texte: ReactNode; iconeClasse?: string; /** En gras et en blanc (la note, comme sur la maquette). */ fort?: boolean }[]
  /** Sans onglets : le profil de l'école dans son espace (ses onglets sont ceux de la page). */
  onglets?: OngletFiche[]
  /** Un bouton posé en haut à droite de la bande (« Changer la bannière » du profil). */
  action?: ReactNode
  /** Un bouton posé sur le coin du logo (changer le logo, dans le profil). */
  actionLogo?: ReactNode
  /** Dans une carte qui a déjà son cadre (l'en-tête d'une page de l'espace pro). */
  sansCadre?: boolean
}) {
  return (
    <section className={cn('flex flex-col overflow-hidden', !sansCadre && 'border-y border-border bg-card sm:rounded-lg sm:border')}>
      <div className="relative overflow-hidden bg-linear-[120deg] from-foreground to-primary-hover text-white">
        {action && <div className="absolute top-3 right-3 z-10">{action}</div>}
        {couverture && (
          // La couverture occupe le côté droit : sa photo entière, découpée en arc, un fin arc jaune devant elle et un voile bleu qui la fond dans la bande.
          <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[34%] lg:block">
            <span className="absolute inset-0 bg-warning-bright [clip-path:ellipse(100%_135%_at_100%_50%)]" />
            <div className="absolute inset-y-0 right-0 left-2.5 overflow-hidden [clip-path:ellipse(100%_135%_at_100%_50%)]">
              <img src={couverture} alt="" className="size-full object-cover object-center" />
              <span className="absolute inset-0 bg-linear-to-r from-foreground/45 via-transparent to-transparent" />
            </div>
          </div>
        )}
        <div className="relative flex flex-col gap-5 p-4 pb-5 sm:flex-row sm:items-center sm:gap-7 sm:p-6 lg:min-h-[190px] lg:w-[68%]">
          {/* La photo de l'école, et son logo qui déborde du coin (comme une photo de profil sur une couverture), sans bord blanc. */}
          <div className={cn('relative shrink-0', !sansLogo && 'mb-4 ml-4')}>
            <img src={photo} alt="" className="h-[150px] w-full rounded-2xl bg-border object-cover shadow-dialog sm:h-[130px] sm:w-[220px]" />
            {!sansLogo && <LogoEcole src={logo} nom={nom} alt={logoAlt} genre="ecole" className="absolute -bottom-4 -left-4 size-[72px] rounded-2xl text-base shadow-dialog sm:size-[80px]" />}
            {!sansLogo && actionLogo && <div className="absolute -bottom-6 left-10 z-10 sm:left-12">{actionLogo}</div>}
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            {etiquette && <Badge variant="solid" className="self-start">{etiquette}</Badge>}
            <h1 className="text-titre-sm leading-tight font-extrabold tracking-[-0.01em] [overflow-wrap:anywhere] sm:text-titre-md">{nom}</h1>
            {/* Du texte simple, séparé par de petits traits verticaux (maquette « Fiche IPC ») : pas de pastilles. */}
            {/* Chaque information porte son trait à gauche ; la liste est décalée d'autant et coupée : le trait du début de chaque ligne ne se voit pas. */}
            <div className="overflow-hidden">
              <ul className="-ml-[15px] flex flex-wrap items-center gap-y-1.5">
                {infos.map(({ cle, icone: Icone, texte, iconeClasse, fort }) => (
                  <li key={cle} className="flex items-center gap-1.5 border-l border-white/30 px-3.5 text-sm text-footer-foreground">
                    <Icone className={cn('size-4 shrink-0', iconeClasse)} aria-hidden />
                    {fort ? <b className="text-white">{texte}</b> : texte}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
      {onglets && <OngletsFiche onglets={onglets} />}
    </section>
  )
}

/** Le corps d'une fiche : le contenu de l'onglet à gauche, une colonne de 300 px à droite (en dessous sur téléphone). */
export function GrilleFiche({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-2">{children}</div>
      <aside className="flex min-w-0 flex-col gap-2">{aside}</aside>
    </div>
  )
}

/**
 * « Partager » : la feuille de partage du téléphone, sinon le lien copié
 * (« Lien copié »). `icone` : le bouton rond seul, avec son nom pour les
 * lecteurs d'écran (barre d'action du bas sur téléphone).
 */
export function BoutonPartager({ titre, icone = false, className }: { titre: string; icone?: boolean; className?: string }) {
  const { t } = useTranslation('schools')
  const [copie, setCopie] = useState(false)
  return (
    <Button
      variant="outline"
      size={icone ? 'icon' : 'default'}
      aria-label={icone ? t('ui.partager') : undefined}
      className={className}
      onClick={() =>
        void partager(titre)
          .then((r) => {
            if (r === 'copie') {
              setCopie(true)
              toast.success(t('ui.lienCopie'))
            }
          })
          .catch(() => toast.error(t('ui.partageImpossible')))
      }
    >
      <Send aria-hidden />
      {!icone && (copie ? t('ui.lienCopie') : t('ui.partager'))}
    </Button>
  )
}

/** Une vidéo d'une galerie : son image, le bouton lecture au centre, son titre en bas à gauche. */
export function TuileVideo({ poster, src, titre, onClick, className, grand, legende = true }: { poster?: string; src?: string; titre: string; onClick: () => void; className?: string; grand?: boolean; legende?: boolean }) {
  return (
    <Button variant="ghost" aria-label={titre} onClick={onClick} className={cn('relative block h-auto overflow-hidden rounded-md border-0 bg-foreground p-0 hover:bg-foreground', className)}>
      {poster || !src ? <img src={poster} alt="" className="block size-full object-cover opacity-85" /> : <video src={src} muted preload="metadata" className="block size-full object-cover opacity-85" />}
      <span className="absolute inset-0 grid place-items-center">
        <span className={cn('grid place-items-center rounded-full bg-card text-primary', grand ? 'size-16' : 'size-12')}>
          <Play className={cn('fill-current', grand ? 'size-7' : 'size-5')} aria-hidden />
        </span>
      </span>
      {legende && <span className="absolute bottom-2 left-2 rounded-full bg-foreground/80 px-2 py-0.5 text-xs font-bold text-white">{titre}</span>}
    </Button>
  )
}

/** Une photo d'une galerie, avec son nom en bas sur un dégradé (albums) ou sans ; `libelle` : ce que lit un lecteur d'écran quand il n'y a pas de nom. */
export function TuilePhoto({ src, nom, libelle, onClick, className }: { src: string; nom?: string; libelle?: string; onClick: () => void; className?: string }) {
  return (
    <Button variant="ghost" aria-label={nom ?? libelle} onClick={onClick} className={cn('relative block h-auto overflow-hidden rounded-md border-0 p-0 whitespace-normal', className)}>
      <img src={src} alt="" className="block size-full object-cover transition-transform hover:scale-[1.02] motion-reduce:transition-none" />
      {nom && <span className="absolute inset-x-0 bottom-0 bg-linear-to-b from-transparent to-foreground/85 px-2.5 pt-[18px] pb-2 text-left text-meta font-bold text-white">{nom}</span>}
    </Button>
  )
}

/** Un album d'une galerie : sa couverture (la première photo ou vidéo), son nom en bas et le nombre de médias à droite. */
export function TuileAlbum({ couverture, video, nom, nombre, libelle, onClick, className, icone: Icone = Images }: { couverture: string; video?: boolean; nom: string; nombre: number; libelle: string; onClick: () => void; className?: string; /** L'icône de l'album (d'après son titre). */ icone?: LucideIcon }) {
  return (
    <Button variant="ghost" aria-label={libelle} onClick={onClick} className={cn('group relative block h-auto overflow-hidden rounded-md border-0 bg-foreground p-0 whitespace-normal hover:bg-foreground', className)}>
      {video ? <video src={couverture} muted preload="metadata" className="block size-full object-cover" /> : <img src={couverture} alt="" className="block size-full object-cover transition-transform group-hover:scale-[1.02] motion-reduce:transition-none" />}
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-linear-to-b from-transparent to-foreground/85 px-2.5 pt-6 pb-2">
        <span className="flex min-w-0 items-center gap-1.5 text-left text-meta font-bold text-white">
          <Icone className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 [overflow-wrap:anywhere]">{nom}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-card px-2 py-0.5 text-xs font-bold text-foreground">
          {video ? <Play className="size-3 fill-current" aria-hidden /> : <ImageIcon className="size-3.5" aria-hidden />}
          {nombre}
        </span>
      </span>
    </Button>
  )
}

/** Squelette d'une fiche : fil, en-tête, puis le contenu et la colonne de droite. */
export function SqueletteFiche() {
  return (
    <SkeletonZone className="gap-2 sm:gap-3">
      <Skeleton className="mx-4 h-3.5 w-40 sm:mx-0" />
      <div className="overflow-hidden border-y border-border bg-card sm:rounded-lg sm:border">
        <Skeleton className="h-[130px] w-full rounded-none sm:h-[200px]" />
        <div className="flex flex-col gap-2.5 px-5 pb-4">
          <Skeleton className="-mt-10 size-20 rounded-lg border-[3px] border-card bg-border sm:-mt-14 sm:size-[104px]" />
          <Skeleton className="h-7 w-96 max-w-full" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="flex gap-6 border-t border-border px-5 py-4">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>
      </div>
      <GrilleFiche
        aside={
          <div className="flex flex-col gap-3 border-y border-border bg-card p-4 sm:rounded-lg sm:border">
            <Skeleton className="h-4 w-40" />
            <SkeletonText lines={3} />
          </div>
        }
      >
        <div className="flex flex-col gap-3 border-y border-border bg-card p-5 sm:rounded-lg sm:border">
          <Skeleton className="h-5 w-48" />
          <SkeletonText lines={5} />
        </div>
      </GrilleFiche>
    </SkeletonZone>
  )
}

/**
 * L'aperçu de sa propre page publique (« Voir ma page publique ») : un
 * établissement voit sa fiche comme les visiteurs, sans les actions (favoris,
 * contacter, partager, donner un avis) ; il peut naviguer et répondre aux avis.
 */
export function BandeauApercu({ retour = ROUTES.pro.root }: { /** Où mène « Retour à mon espace » (une entreprise : son espace). */ retour?: string }) {
  const { t } = useTranslation('schools')
  const { account } = useSession()
  // L'équipe YIBOLO (administration) : la page telle que les visiteurs la voient.
  const admin = account?.role === 'administrateur'
  return (
    <Encadre ton="info" icone={Eye} className="rounded-md max-sm:mx-4">
      {t(admin ? 'fiche.apercuPublic.texteAdmin' : 'fiche.apercuPublic.texte')} {/* L'équipe revient à la fiche de l'administration d'où elle a ouvert l'aperçu. */}
      <Lien to={admin ? loadSession('retour-admin', ROUTES.admin) : retour} className="font-bold whitespace-nowrap text-primary">
        {t(admin ? 'fiche.apercuPublic.retourAdmin' : 'fiche.apercuPublic.retour')}
      </Lien>
    </Encadre>
  )
}
