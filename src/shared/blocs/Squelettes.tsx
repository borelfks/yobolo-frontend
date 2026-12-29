import { useTranslation } from 'react-i18next'
import { Skeleton } from '@/shared/shadcn/skeleton'
import { cn } from '@/shared/utils/cn'

/**
 * Squelettes prêts à l'emploi : ils reprennent la forme des blocs du canevas
 * (mêmes hauteurs, mêmes écarts) pour que la page ne saute pas à l'arrivée
 * des données. Le conteneur annonce le chargement ; les blocs sont muets.
 */
export function SkeletonZone({ children, className }: { children: React.ReactNode; className?: string }) {
  const { t } = useTranslation()
  return (
    <div role="status" aria-label={t('loading')} aria-busy="true" className={cn('flex flex-col gap-4', className)}>
      {children}
    </div>
  )
}

/** Quelques lignes de texte ; la dernière est plus courte. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn('h-3.5', i === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  )
}

/** En-tête de page : fil d'Ariane, titre, description, boutons. */
export function SkeletonPageHeader({ actions = 0, description = true }: { actions?: number; description?: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-7 w-72 max-w-full" />
        {description && <Skeleton className="h-4 w-96 max-w-full" />}
      </div>
      {actions > 0 && (
        <div className="flex gap-2">
          {Array.from({ length: actions }, (_, i) => (
            <Skeleton key={i} className="h-10 w-32 rounded-full" />
          ))}
        </div>
      )}
    </div>
  )
}

/** Une carte : image (facultative), titre, deux lignes. */
export function SkeletonCard({ image = false, className }: { image?: boolean; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-lg border border-border bg-card', className)}>
      {image && <Skeleton className="h-36 w-full rounded-none" />}
      <div className="flex flex-col gap-2.5 p-4">
        <Skeleton className="h-4 w-3/4" />
        <SkeletonText lines={2} />
      </div>
    </div>
  )
}

/** Une liste de lignes (avatar ou pastille, deux lignes de texte, action). */
export function SkeletonList({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-border bg-card px-5', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cn('flex items-center gap-3 py-3.5', i > 0 && 'border-t border-border')}>
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
      ))}
    </div>
  )
}

/** Un tableau : en-tête et lignes. */
export function SkeletonTable({ rows = 6, columns = 4, className }: { rows?: number; columns?: number; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-lg border border-border bg-card', className)}>
      <div className="flex gap-6 border-b border-border px-4 py-3">
        {Array.from({ length: columns }, (_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-6 border-b border-border px-4 py-3.5 last:border-b-0">
          {Array.from({ length: columns }, (_, c) => (
            <Skeleton key={c} className={cn('h-3.5 flex-1', c === 0 && 'flex-[2]')} />
          ))}
        </div>
      ))}
    </div>
  )
}

/** Une rangée de chiffres clés (tuiles). */
export function SkeletonStats({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-lg bg-muted px-4 py-3.5">
          <Skeleton className="h-3 w-24 bg-border" />
          <Skeleton className="h-6 w-16 bg-border" />
        </div>
      ))}
    </div>
  )
}

/** Une publication en chargement : photo ronde, nom et date, deux lignes de texte, l'image (le fil de l'accueil). */
export function SquelettePublication() {
  return (
    <div className="flex flex-col gap-3 border-y border-border bg-card p-4 lg:rounded-lg lg:border">
      <div className="flex gap-2">
        <Skeleton className="size-12 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-2/3" />
      <Skeleton className="h-48 w-full" />
    </div>
  )
}

/** Une carte du style des publications : blanche, bordée, des barres grises dedans. */
const CARTE = 'flex flex-col gap-3 border-y border-border bg-card p-4 lg:rounded-lg lg:border'

/** L'en-tête d'une page : fil d'Ariane, titre, phrase ; des onglets s'il en a. */
function EnTeteSquelette({ onglets = false }: { onglets?: boolean }) {
  return (
    <div className={CARTE}>
      <Skeleton className="h-3 w-40" />
      <Skeleton className="h-7 w-72 max-w-full" />
      <Skeleton className="h-4 w-96 max-w-full" />
      {onglets && (
        <div className="flex gap-6 border-t border-border pt-3">
          {['w-24', 'w-20', 'w-28', 'w-20'].map((l, i) => (
            <Skeleton key={i} className={cn('h-4', l)} />
          ))}
        </div>
      )}
    </div>
  )
}

/** Quelques lignes de texte dans une carte, avec un titre. */
function CarteTexte({ lignes = 3, className }: { lignes?: number; className?: string }) {
  return (
    <div className={cn(CARTE, className)}>
      <Skeleton className="h-5 w-48" />
      <SkeletonText lines={lignes} />
    </div>
  )
}

/** Une liste (écoles, offres, consultants) : l'en-tête et ses filtres, puis des vignettes. */
function SqueletteListe() {
  return (
    <>
      <div className={CARTE}>
        <Skeleton className="h-7 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-11 rounded-md" />
          ))}
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="overflow-hidden border-y border-border bg-card lg:rounded-lg lg:border">
            <Skeleton className="h-36 w-full rounded-none" />
            <div className="flex flex-col gap-2.5 p-4">
              <Skeleton className="h-4 w-3/4" />
              <SkeletonText lines={2} />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

/** Une fiche (établissement, formation, offre, consultant, entreprise) : son bandeau et ses onglets, le contenu et sa colonne. */
function SqueletteFiche() {
  return (
    <>
      <div className={cn(CARTE, 'p-0 lg:p-0')}>
        <Skeleton className="h-40 w-full rounded-none lg:rounded-t-lg lg:rounded-b-none" />
        <div className="flex flex-col gap-3 px-4 pb-4">
          <Skeleton className="h-7 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
          <div className="flex gap-6 border-t border-border pt-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-20" />
            ))}
          </div>
        </div>
      </div>
      <div className="grid gap-2 sm:gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-2 sm:gap-3">
          <CarteTexte lignes={4} />
          <CarteTexte lignes={3} />
        </div>
        <CarteTexte lignes={5} />
      </div>
    </>
  )
}

/** Un formulaire (Postuler, Demander, créer ou modifier) : l'en-tête, puis des champs (libellé et case). */
function SqueletteFormulaire() {
  return (
    <>
      <EnTeteSquelette />
      <div className={CARTE}>
        <Skeleton className="h-5 w-48" />
        <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-11 w-full rounded-md" />
            </div>
          ))}
        </div>
        <Skeleton className="h-24 w-full rounded-md" />
      </div>
    </>
  )
}

/** Une page de « Mon compte » : le menu à gauche, l'en-tête et une liste. */
function SqueletteCompte() {
  return (
    <div className="grid items-start gap-2 sm:gap-3 lg:grid-cols-[240px_minmax(0,1fr)]">
      <div className={cn(CARTE, 'hidden lg:flex')}>
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-4 w-36" />
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-2 sm:gap-3">
        <EnTeteSquelette />
        <SkeletonList rows={4} className="rounded-none border-x-0 lg:rounded-lg lg:border-x" />
      </div>
    </div>
  )
}

/** Une page d'espace (pro, entreprise, consultant, admin) : l'en-tête et ses onglets, des chiffres, des cartes. */
function SqueletteEspace() {
  return (
    <>
      <EnTeteSquelette onglets />
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={cn(CARTE, 'gap-2')}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-16" />
          </div>
        ))}
      </div>
      <div className="grid gap-2 sm:gap-3 lg:grid-cols-2">
        <CarteTexte lignes={4} />
        <CarteTexte lignes={4} />
      </div>
    </>
  )
}

type FormeSquelette = 'fil' | 'liste' | 'fiche' | 'formulaire' | 'compte' | 'espace'

/** La forme du squelette d'une adresse : celle de la page qui arrive. */
function formeDe(chemin: string): FormeSquelette {
  const p = chemin.replace(/\/+$/, '')
  if (/^\/(pro|admin)(\/|$)/.test(p)) return /\/(nouvelle|nouveau|modifier|proposition|rendez-vous)(\/|$)/.test(p) ? 'formulaire' : 'espace'
  if (/^\/accueil(\/|$)/.test(p)) return 'fil'
  if (/\/(postuler|demander)(\/|$)|^\/consultation\/devis$|^\/emploi\/preparer-mon-profil$/.test(p)) return 'formulaire'
  if (/^\/(mon-compte|profil|parametres|notifications|favoris|candidatures|mes-consultations|mes-formations|mes-publications|profil-professionnel)(\/|$)/.test(p)) return 'compte'
  if (/^\/ecoles\/(formations|[^/]+\/etablissement)\/|^\/ecoles\/auto-ecoles\/[^/]+|^\/consultation\/(consultants|formations)\/|^\/emploi\/(offres|entreprises)\//.test(p)) return 'fiche'
  if (/^\/(ecoles|emploi|consultation)(\/|$)/.test(p)) return 'liste'
  return 'espace'
}

/**
 * Le squelette d'une page en chargement (demandes du 2026-12-28 : « le skeleton,
 * pas le spinner », « comme pour les publications », « pas la même forme
 * partout ») : dans le style des publications (cartes blanches, barres
 * grises), à la forme de la page qui arrive (fil, liste, fiche, formulaire,
 * page de « Mon compte », page d'un espace), d'après son adresse. Sert pendant
 * le chargement d'une page, de ses données et des gardes d'accès, dans tous les cadres.
 */
export function SqueletteContenu({ className }: { className?: string }) {
  // L'adresse de la page qui arrive (lue dans le navigateur : ce squelette sert aussi hors du routeur, au démarrage).
  const forme = formeDe(window.location.pathname)
  return (
    // Dans la colonne de la page (1128 px au plus, centrée), jamais sur toute la largeur de l'écran ;
    // dans le cadre public, avec la marge des pages (dans un espace, le cadre a déjà la sienne).
    <SkeletonZone className={cn('mx-auto w-full max-w-page gap-2 sm:gap-3 in-[.cadre-public]:pb-4 in-[.cadre-public]:sm:px-4 in-[.cadre-public]:sm:pt-4', className)}>
      {forme === 'fil' && (
        <div className="mx-auto flex w-full max-w-xl flex-col gap-2">
          <SquelettePublication />
          <SquelettePublication />
        </div>
      )}
      {forme === 'liste' && <SqueletteListe />}
      {forme === 'fiche' && <SqueletteFiche />}
      {forme === 'formulaire' && <SqueletteFormulaire />}
      {forme === 'compte' && <SqueletteCompte />}
      {forme === 'espace' && <SqueletteEspace />}
    </SkeletonZone>
  )
}
