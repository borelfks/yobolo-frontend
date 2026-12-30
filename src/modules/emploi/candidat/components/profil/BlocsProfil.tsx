import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BadgeCheck, ChevronDown, Pencil, Plus, CircleAlert, CircleCheck, Clock, ShieldX, type LucideIcon } from 'lucide-react'
import type { EtatPieces } from '@/modules/emploi/candidat/candidatProfil'
import { BarreEtapes } from '@/shared/blocs/Formulaire'
import { Carte } from '@/shared/blocs/Fiche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import type { ProfilPro } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { dateRelative } from '@/shared/utils/dates'

/**
 * L'état du profil, en badge de vérification comme les autres de l'application
 * (« Établissement vérifié ») : une pilule ronde avec son icône pleine,
 * posée à côté du nom ; vérifié et validé (vert), vérification en cours
 * (ambre), non validé (rouge), à compléter (gris).
 */
export function StatutProfil({ statut, className }: { statut?: ProfilPro['statut']; /** Pour le resserrer (téléphone). */ className?: string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.statut' })
  const [variante, Icone, cle]: ['green' | 'amber' | 'red' | 'gray', LucideIcon, 'valide' | 'attente' | 'refuse' | 'aCompleter'] =
    statut === 'Validé' ? ['green', BadgeCheck, 'valide'] : statut === 'En attente' ? ['amber', Clock, 'attente'] : statut === 'Refusé' ? ['red', ShieldX, 'refuse'] : ['gray', CircleAlert, 'aCompleter']
  return (
    <Badge variant={variante} className={cn('h-7 gap-1.5 px-3 text-meta [&>svg]:size-4', className)}>
      <Icone aria-hidden />
      {t(cle)}
    </Badge>
  )
}

/** L'état d'une catégorie de pièces, en badge : à fournir, optionnel, à envoyer, en cours de vérification, vérifiée, action requise. */
export function BadgePieces({ etat, pluriel = false }: { etat: EtatPieces; pluriel?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.pieces' })
  const variante = ({ aFournir: 'amber', optionnel: 'gray', aEnvoyer: 'blue', enVerification: 'green', verifiee: 'green', actionRequise: 'amber' } as const)[etat]
  const Icone = etat === 'verifiee' || etat === 'enVerification' ? CircleCheck : etat === 'aFournir' || etat === 'actionRequise' ? CircleAlert : undefined
  return (
    <Badge variant={variante} className="h-auto min-h-6 py-0.5 whitespace-normal">
      {Icone && <Icone aria-hidden />}
      {etat === 'verifiee' && pluriel ? t('verifiees') : t(etat)}
    </Badge>
  )
}

/**
 * Le choix de la visibilité du profil (images du client) : « Visible aux
 * entreprises après validation » ou « Masquer mon profil », chacun en carte
 * avec son rond et sa phrase ; `court` : les titres seuls (téléphone, colonne étroite) ;
 * `colonnes` : les deux choix côte à côte à partir de la tablette (onglet Visibilité, 2026-12-30).
 */
export function ChoixVisibilite({ visible, onChange, court = false, colonnes = false, disabled }: { visible: boolean; onChange: (visible: boolean) => void; court?: boolean; colonnes?: boolean; disabled?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.visibilite' })
  return (
    <RadioGroup value={visible ? 'visible' : 'masque'} onValueChange={(v) => onChange(v === 'visible')} aria-label={t('titre')} className={cn('gap-2.5', colonnes && 'sm:grid-cols-2')} disabled={disabled}>
      {(['visible', 'masque'] as const).map((v) => (
        <RadioGroupCard key={v} value={v} className="items-start gap-3 p-3.5 data-[state=checked]:border-success data-[state=checked]:bg-success-soft">
          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-input bg-card group-data-[state=checked]:border-primary">
            <span className="size-2.5 rounded-full bg-primary opacity-0 group-data-[state=checked]:opacity-100" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-sm text-foreground">{t(`${v}.titre`)}</b>
            {!court && <span className="text-sm text-foreground-soft">{t(`${v}.texte`)}</span>}
          </span>
        </RadioGroupCard>
      ))}
    </RadioGroup>
  )
}

/** Une information de la fiche : l'icône, le libellé en gras, puis la valeur (« Non précisé » sans valeur). */
export function InfoProfil({ icone: Icone, libelle, children }: { icone: LucideIcon; libelle: string; children?: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro' })
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <Icone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div className="flex min-w-0 flex-col">
        <b className="text-sm text-foreground">{libelle}</b>
        <span className="text-sm [overflow-wrap:anywhere] text-foreground-soft">{children || t('nonPrecise')}</span>
      </div>
    </div>
  )
}

/**
 * Une rubrique du profil, comme sur les écrans du client : sur ordinateur,
 * une carte avec son icône et son titre, toujours ouverte ; sur téléphone,
 * une ligne qui se déplie (fermée au départ, sauf `ouverte` ; `forcee` :
 * ouverte pendant qu'un champ y est en erreur). `dansCarte` : une rubrique à
 * l'intérieur d'une carte, séparée par un filet (profil public).
 */
export function RubriqueProfil({ icone: Icone, titre, children, ouverte = false, forcee = false, dansCarte = false, className }: { icone: LucideIcon; titre: ReactNode; children: ReactNode; ouverte?: boolean; forcee?: boolean; dansCarte?: boolean; className?: string }) {
  const [ouvert, setOuvert] = useState(ouverte)
  const visible = ouvert || forcee
  const entete = (
    <>
      <span className="hidden items-center gap-2 lg:flex">
        <Icone className="size-5 shrink-0 text-primary" aria-hidden />
        {titre}
      </span>
      <button type="button" aria-expanded={visible} onClick={() => setOuvert(!ouvert)} className="flex min-h-10 w-full items-center gap-2 text-left lg:hidden">
        <Icone className="size-5 shrink-0 text-primary" aria-hidden />
        <span className="min-w-0 flex-1">{titre}</span>
        <ChevronDown className={cn('size-5 shrink-0 text-foreground-soft transition-transform motion-reduce:transition-none', visible && 'rotate-180')} aria-hidden />
      </button>
    </>
  )
  const corps = <div className={cn('flex min-w-0 flex-col gap-3.5', !visible && 'max-lg:hidden')}>{children}</div>
  if (dansCarte)
    return (
      <section className={cn('flex flex-col gap-2 border-t border-border pt-3 lg:flex-row lg:gap-4 lg:pt-4', className)}>
        <h3 className="text-sm font-bold text-foreground lg:w-44 lg:shrink-0">{entete}</h3>
        <div className="min-w-0 flex-1">{corps}</div>
      </section>
    )
  return (
    <Carte className={cn('gap-3.5 max-lg:py-3', className)}>
      <h2 className="text-lg font-bold text-foreground max-lg:text-base">{entete}</h2>
      {corps}
    </Carte>
  )
}

/** « aujourd’hui » → « Aujourd’hui ». */
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * Les trois temps de la vérification d'un dossier, les mêmes partout
 * (« Dossier soumis à vérification », « Justificatifs et vérification ») :
 * Dossier transmis (sa date), Vérification des informations et justificatifs
 * (en cours, terminée), Résultat communiqué (sa date) ; `aEnvoyer` : des pièces
 * changées pas encore envoyées, le dossier est de nouveau à transmettre.
 */
export function EtapesVerification({ profil, aEnvoyer = false }: { profil?: ProfilPro; aEnvoyer?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier.soumis' })
  const transmis = !!profil?.statut && !aEnvoyer
  const decide = transmis && (profil?.statut === 'Validé' || profil?.statut === 'Refusé')
  const quand = (d?: string) => (d ? majuscule(dateRelative(d, { unite: 'day' })) : '')
  return (
    <BarreEtapes
      cercles
      nombre={3}
      courante={!transmis ? 0 : decide ? 3 : 1}
      noms={[t('etapes.transmis'), t('etapes.verification'), t('etapes.resultat')]}
      etats={[transmis ? quand(profil?.le) : t('etats.aFaire'), decide ? t('etats.terminee') : transmis ? t('etats.enCours') : t('etats.aVenir'), decide ? quand(profil?.decideeLe) || t('etats.communique') : t('etats.aVenir')]}
    />
  )
}

/** Une ligne du parcours : le libellé (Formation, Expérience), ses éléments, puis « Ajouter… ». */
export function LigneParcours({ libelle, icone: Icone, ajouter, onAjouter, children }: { libelle: string; icone: LucideIcon; ajouter: string; /** Absent : en lecture seule (dossier en vérification). */ onAjouter?: () => void; children?: ReactNode[] }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro' })
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0 sm:flex-row sm:gap-4">
      <span className="flex w-36 shrink-0 items-center gap-2 self-start text-sm font-bold text-foreground">
        <Icone className="size-5 text-primary" aria-hidden />
        {libelle}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:border-l sm:border-border sm:pl-4">
        {children?.length ? children : <span className="text-sm text-muted-foreground">{t('aucunElement')}</span>}
        {onAjouter && (
          <Button type="button" variant="link" className="h-auto self-start p-0 text-sm" onClick={onAjouter}>
            <Plus aria-hidden />
            {ajouter}
          </Button>
        )}
      </div>
    </div>
  )
}

/** Un élément du parcours : son titre, son détail, et le crayon qui le modifie. */
export function ElementParcours({ titre, detail, onModifier, libelle }: { titre: string; detail: string; /** Absent : en lecture seule (dossier en vérification). */ onModifier?: () => void; libelle: string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold [overflow-wrap:anywhere] text-foreground">{titre}</span>
        {detail && <span className="text-xs [overflow-wrap:anywhere] text-muted-foreground">{detail}</span>}
      </div>
      {onModifier && (
        <Button type="button" variant="ghost" size="icon" className="size-10 shrink-0 text-muted-foreground lg:size-8" onClick={onModifier} aria-label={libelle}>
          <Pencil className="size-4" aria-hidden />
        </Button>
      )}
    </div>
  )
}
