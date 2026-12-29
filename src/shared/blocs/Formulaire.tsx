import { createElement, useState, type ComponentProps, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useBlocker } from '@tanstack/react-router'
import { Check, ChevronDown, CircleAlert, Eye, FileText, Upload, X, type LucideIcon } from 'lucide-react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { Checkbox } from '@/shared/shadcn/checkbox'
import { Input } from '@/shared/shadcn/input'
import { Label } from '@/shared/shadcn/label'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/shadcn/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/shadcn/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'
import { cn } from '@/shared/utils/cn'
import { filtreStrict, motCleTrouve, valeurCherchee, type MotCle } from '@/shared/utils/recherche'
import { INDICATIF } from '@/shared/utils/telephone'
import { forceDuMotDePasse, NIVEAUX_FORCE } from '@/shared/utils/motDePasse'
import { useColleEnBas } from '@/shared/hooks/useColleEnBas'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'

/**
 * Un champ de formulaire du canevas : libellé (14 px, gras), astérisque rouge
 * si `requis`, « (facultatif) » si `facultatif`, le champ, puis l'aide (12 px)
 * ou le message d'erreur en rouge. `id` : celui du champ (relié au libellé).
 */
export function Champ({
  id,
  label,
  requis,
  facultatif,
  aide,
  erreur,
  action,
  className,
  children,
}: {
  id: string
  label: ReactNode
  requis?: boolean
  facultatif?: boolean
  aide?: ReactNode
  erreur?: string
  /** Un lien posé à droite du libellé (« Mot de passe oublié ? »). */
  action?: ReactNode
  className?: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <span className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id} className="inline">
          {label}
          {requis && <span className="ml-1 text-destructive">*</span>}
          {facultatif && <span className="ml-1 font-medium text-muted-foreground">{t('formulaire.facultatif')}</span>}
        </Label>
        {action}
      </span>
      {children}
      {erreur ? (
        <p id={`${id}-erreur`} className="text-xs font-semibold text-destructive">
          {erreur}
        </p>
      ) : (
        aide && <p className="text-xs font-medium text-muted-foreground">{aide}</p>
      )}
    </div>
  )
}

/** Le champ du canevas, en 48 px (écrans de connexion et d'inscription). */
export function ChampTexte({ className, ...props }: ComponentProps<typeof Input>) {
  return <Input className={cn('h-12', className)} {...props} />
}

/** Un numéro de téléphone : l'indicatif (« +237 », seul pays ouvert) dans sa case, puis le numéro ; `taille` lg 48 px, md 44 px. */
export function ChampTelephone({ className, taille = 'lg', ...props }: Omit<ComponentProps<typeof Input>, 'type'> & { taille?: 'lg' | 'md' }) {
  return (
    <div className="flex gap-2">
      <Indicatif taille={taille} />
      <Input type="tel" inputMode="tel" placeholder="690 12 34 56" className={cn('min-w-0 flex-1', taille === 'lg' ? 'h-12' : 'h-11', className)} {...props} />
    </div>
  )
}

/** L'indicatif du pays, dans une case grise à gauche d'un numéro (rien à choisir : seuls les numéros camerounais sont acceptés). */
export function Indicatif({ taille = 'lg' }: { taille?: 'lg' | 'md' }) {
  return <span className={cn('grid shrink-0 place-items-center rounded-sm border border-input bg-muted px-3.5 text-ui font-bold text-foreground', taille === 'lg' ? 'h-12' : 'h-11')}>{INDICATIF}</span>
}

/** Mot de passe avec « Afficher » / « Masquer » posé dans le champ (connexion du canevas). */
export function ChampMotDePasse({ className, ...props }: Omit<ComponentProps<typeof Input>, 'type'>) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input type={visible ? 'text' : 'password'} className={cn('h-12 pr-24', className)} {...props} />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        aria-label={visible ? t('formulaire.motDePasse.masquerAria') : t('formulaire.motDePasse.afficherAria')}
        className="absolute top-2 right-2 px-2.5 text-primary hover:bg-primary-soft hover:text-primary"
      >
        {visible ? t('formulaire.motDePasse.masquer') : t('formulaire.motDePasse.afficher')}
      </Button>
    </div>
  )
}

const COULEURS_FORCE = ['bg-destructive', 'bg-warning', 'bg-success-bright', 'bg-success-bright'] as const

/** La solidité du mot de passe : quatre barres de 5 px et « 8 caractères minimum · Bon mot de passe ». */
export function JaugeMotDePasse({ motDePasse, aide }: { motDePasse: string; aide: string }) {
  const { t } = useTranslation()
  const force = forceDuMotDePasse(motDePasse)
  return (
    <div className="flex flex-col gap-1.5" aria-live="polite">
      <span className="mt-0.5 grid grid-cols-4 gap-1" aria-hidden>
        {NIVEAUX_FORCE.map((niveau, rang) => (
          <i key={niveau} className={cn('h-[5px] rounded-full', rang < force ? COULEURS_FORCE[force - 1] : 'bg-track')} />
        ))}
      </span>
      <span className="text-xs font-medium text-muted-foreground">
        {aide}
        {force > 0 && <> · {t(`formulaire.motDePasse.jauge.${NIVEAUX_FORCE[force - 1] ?? 'faible'}`)}</>}
      </span>
    </div>
  )
}

/**
 * Une case à cocher et son libellé (14 px, demi-gras). `erreur` : une case obligatoire
 * (« Je certifie… ») ; son message s'affiche dessous, comme pour un champ, jamais en message éphémère.
 */
export function CaseACocher({ label, className, erreur, ...props }: ComponentProps<typeof Checkbox> & { label: ReactNode; erreur?: string }) {
  const caseSeule = (
    <label className={cn('flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-foreground', className)}>
      <Checkbox aria-invalid={erreur ? true : undefined} {...props} />
      {label}
    </label>
  )
  if (erreur === undefined) return caseSeule
  return (
    <div className="flex flex-col gap-1.5">
      {caseSeule}
      {erreur && <p className="text-xs font-semibold text-destructive">{erreur}</p>}
    </div>
  )
}

const TONS = {
  info: 'border-primary-line bg-primary-soft text-primary-strong',
  succes: 'border-success-soft bg-success-soft text-success',
  attention: 'border-warning-soft bg-warning-soft text-warning-strong',
  erreur: 'border-destructive-line bg-destructive-soft text-destructive-hover',
} as const

/** Un encadré de message : information (bleu), réussite (vert), attention (ambre) ou erreur (rouge, annoncée). */
export function Encadre({ ton, icone: Icone = CircleAlert, children, className }: { ton: keyof typeof TONS; icone?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <div role={ton === 'erreur' ? 'alert' : undefined} className={cn('flex items-start gap-2.5 rounded-sm border px-3.5 py-3 text-sm leading-normal', TONS[ton], className)}>
      <Icone className="mt-px size-[18px] shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

const COLONNES: Record<number, string> = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5', 6: 'grid-cols-6' }

/**
 * Les étapes d'un parcours : une barre de 6 px par étape (bleue jusqu'à
 * l'étape en cours) et, si `noms` est donné, « 1. Profil » dessous ; sur
 * téléphone, au-delà de 4 étapes, une seule ligne « Étape 4 sur 6 : Votre accès ».
 * `cercles` : des cercles reliés, avec l'état de chaque étape (`etats`) dessous.
 */
export function BarreEtapes({ nombre, courante, noms, cercles = false, etats }: { nombre: number; courante: number; noms?: string[]; cercles?: boolean; etats?: string[] }) {
  const { t } = useTranslation()
  if (cercles && noms) return <EtapesEnCercles nombre={nombre} courante={courante} noms={noms} etats={etats} />
  const resume = !!noms && nombre > 4
  return (
    <div className="flex flex-col gap-2">
    <ol aria-label={t('formulaire.etapes.aria')} className={cn('grid', COLONNES[nombre] ?? 'grid-cols-4', noms ? 'gap-2' : 'gap-1.5')}>
      {Array.from({ length: nombre }, (_, k) => (
        <li key={k} aria-current={k === courante ? 'step' : undefined} className="flex flex-col gap-2">
          <span className={cn('block h-1.5 rounded-full', k <= courante ? 'bg-primary' : 'bg-track')} />
          {noms && (
            <span className={cn('text-xs font-bold', resume && 'max-sm:sr-only', k === courante ? 'text-primary-strong' : k < courante ? 'text-foreground' : 'text-muted-foreground')}>
              {k + 1}. {noms[k]}
            </span>
          )}
          {!noms && <span className="sr-only">{t('formulaire.etapes.etape', { n: k + 1, total: nombre })}</span>}
        </li>
      ))}
    </ol>
    {resume && (
      <p aria-hidden className="text-xs font-bold text-primary-strong sm:hidden">
        {t('formulaire.etapes.etapeNom', { n: courante + 1, total: nombre, nom: noms[courante] })}
      </p>
    )}
    </div>
  )
}

/**
 * La variante en cercles de `BarreEtapes` (dossier du candidat, images du
 * client, 2026-12-28) : un cercle par étape, relié au suivant par un trait ;
 * étape faite en vert avec une coche, étape en cours en bleu, à venir en gris ;
 * le nom dessous et, s'il est donné, son état (« Complété », « En cours », « À venir »).
 * `courante` égal au nombre d'étapes : toutes sont faites.
 */
function EtapesEnCercles({ nombre, courante, noms, etats }: { nombre: number; courante: number; noms: string[]; etats?: string[] }) {
  const { t } = useTranslation()
  return (
    <ol aria-label={t('formulaire.etapes.aria')} className={cn('grid', COLONNES[nombre] ?? 'grid-cols-3')}>
      {Array.from({ length: nombre }, (_, k) => {
        const faite = k < courante
        const enCours = k === courante
        return (
          <li key={k} aria-current={enCours ? 'step' : undefined} className="relative flex flex-col items-center gap-1.5 px-1 text-center">
            {k < nombre - 1 && <span aria-hidden className={cn('absolute top-4 left-1/2 h-0.5 w-full', faite ? 'bg-success' : 'bg-border')} />}
            <span
              className={cn(
                'relative grid size-8 place-items-center rounded-full text-sm font-extrabold',
                faite ? 'bg-success text-white' : enCours ? 'bg-primary text-white ring-4 ring-primary-soft' : 'border-2 border-border bg-card text-muted-foreground',
              )}
            >
              {faite ? <Check className="size-4" strokeWidth={3} aria-hidden /> : k + 1}
              <span className="sr-only">{t('formulaire.etapes.etape', { n: k + 1, total: nombre })}</span>
            </span>
            <span className={cn('text-sm leading-tight font-bold', faite || enCours ? 'text-foreground' : 'text-muted-foreground')}>{noms[k]}</span>
            {etats?.[k] && <span className={cn('text-xs leading-tight font-semibold', faite ? 'text-success' : enCours ? 'text-primary' : 'text-muted-foreground')}>{etats[k]}</span>}
          </li>
        )
      })}
    </ol>
  )
}

/**
 * Une liste déroulante (brique Select) à partir d'une liste d'options.
 * `grand` : 48 px, comme les champs des écrans de connexion et d'inscription.
 * `recherche` : une longue liste (les villes du découpage géographique) : un
 * champ de recherche en tête (son texte d'aide), les options rangées par `groupe`.
 */
export function ListeDeroulante({
  id,
  valeur,
  onChange,
  options,
  placeholder,
  grand = false,
  invalide,
  disabled,
  ariaLabel,
  recherche,
}: {
  id?: string
  valeur: string
  onChange: (valeur: string) => void
  /** `icone` : une icône devant le libellé (icône d'un point clé) ; avec `recherche` : `groupe`, son titre de groupe, et `motsCles`, d'autres mots qui la trouvent (les spécialités d'une filière). */
  options: { value: string; label: string; icone?: LucideIcon; groupe?: string; motsCles?: MotCle[] }[]
  placeholder?: string
  grand?: boolean
  invalide?: boolean
  disabled?: boolean
  ariaLabel?: string
  recherche?: string
}) {
  if (recherche)
    return <ListeAvecRecherche id={id} valeur={valeur} onChange={onChange} options={options} placeholder={placeholder} grand={grand} invalide={invalide} disabled={disabled} ariaLabel={ariaLabel} recherche={recherche} />
  return (
    <Select value={valeur} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} size={grand ? 'lg' : 'default'} aria-invalid={invalide || undefined} aria-label={ariaLabel} aria-describedby={invalide && id ? `${id}-erreur` : undefined}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-72">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.icone && createElement(o.icone, { className: 'size-4 shrink-0 text-primary', 'aria-hidden': true })}
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Le nom d'une option trouvée et, dessous en petit, le mot-clé qui l'a fait trouver (« Spécialité : Banque et Finance »). */
function NomTrouve({ libelle, motsCles, texte }: { libelle: string; motsCles?: MotCle[]; texte: string }) {
  const trouve = motCleTrouve(libelle, motsCles, texte)
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate">{libelle}</span>
      {trouve && <span className="truncate text-xs font-normal text-muted-foreground">{trouve}</span>}
    </span>
  )
}

/** La `ListeDeroulante` d'une longue liste : le même champ, qui ouvre une recherche et les options rangées par groupe. */
function ListeAvecRecherche({
  id,
  valeur,
  onChange,
  options,
  placeholder,
  grand,
  invalide,
  disabled,
  ariaLabel,
  recherche,
}: {
  id?: string
  valeur: string
  onChange: (valeur: string) => void
  options: { value: string; label: string; groupe?: string; motsCles?: MotCle[] }[]
  placeholder?: string
  grand: boolean
  invalide?: boolean
  disabled?: boolean
  ariaLabel?: string
  recherche: string
}) {
  const { t } = useTranslation()
  const [ouverte, setOuverte] = useState(false)
  const [texte, setTexte] = useState('')
  const choisie = options.find((o) => o.value === valeur)
  const groupes = [...new Set(options.map((o) => o.groupe ?? ''))]
  return (
    <Popover open={ouverte} onOpenChange={setOuverte}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-invalid={invalide || undefined}
          aria-label={ariaLabel}
          aria-describedby={invalide && id ? `${id}-erreur` : undefined}
          className={cn(
            'flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-sm border border-input bg-card px-3 text-left text-ui font-medium text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive',
            grand && 'h-12',
            !choisie && 'font-normal text-subtle-foreground',
          )}
        >
          <span className="truncate">{choisie?.label ?? placeholder}</span>
          <ChevronDown className="size-[18px] shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        {/* Une recherche stricte : l'option contient le texte tapé, sans tenir compte des accents ni des majuscules. */}
        <Command filter={filtreStrict}>
          <CommandInput placeholder={recherche} value={texte} onValueChange={setTexte} />
          <CommandList className="max-h-72">
            <CommandEmpty>{t('tableau.aucun')}</CommandEmpty>
            {groupes.map((g) => (
              <CommandGroup key={g || 'sans-groupe'} heading={g || undefined}>
                {options
                  .filter((o) => (o.groupe ?? '') === g)
                  .map((o) => (
                    <CommandItem
                      key={o.value}
                      value={valeurCherchee(`${o.label} ${o.groupe ?? ''}`, o.value, o.motsCles)}
                      onSelect={() => {
                        onChange(o.value)
                        setOuverte(false)
                      }}
                      className={cn('justify-between gap-2', o.value === valeur && 'font-bold')}
                    >
                      <NomTrouve libelle={o.label} motsCles={o.motsCles} texte={texte} />
                      {o.value === valeur && <Check className="size-4 text-primary" aria-hidden />}
                    </CommandItem>
                  ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/**
 * Une liste à choix multiples (canevas : « Villes souhaitées », « Mode de
 * travail », « Langues ») : un champ comme une liste déroulante, qui montre les
 * choix séparés par une virgule et ouvre des cases à cocher.
 */
export function ListeMultiple({
  id,
  valeurs,
  onChange,
  options,
  placeholder,
  invalide,
  grand = false,
  ariaLabel,
  className,
  recherche,
}: {
  id?: string
  valeurs: string[]
  onChange: (valeurs: string[]) => void
  /** Avec `recherche` : `motsCles`, d'autres mots qui trouvent l'option (les spécialités d'une filière) ; `groupe`, son titre de groupe (les villes rangées par région, comme `ListeDeroulante`). */
  options: { value: string; label: string; motsCles?: MotCle[]; groupe?: string }[]
  placeholder: string
  invalide?: boolean
  /** 48 px, comme les champs des écrans de connexion et d'inscription. */
  grand?: boolean
  /** Le nom du champ quand il n'a pas d'étiquette (filtre d'une liste). */
  ariaLabel?: string
  className?: string
  /** Une longue liste (domaines, filières) : un champ de recherche en tête (son texte d'aide). */
  recherche?: string
}) {
  const { t } = useTranslation()
  const [texte, setTexte] = useState('')
  const choisies = options.filter((o) => valeurs.includes(o.value))
  const groupes = [...new Set(options.map((o) => o.groupe ?? ''))]
  const basculer = (valeur: string) => onChange(valeurs.includes(valeur) ? valeurs.filter((v) => v !== valeur) : [...valeurs, valeur])
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-invalid={invalide || undefined}
          aria-label={ariaLabel}
          aria-describedby={invalide && id ? `${id}-erreur` : undefined}
          className={cn(
            'flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-sm border border-input bg-card px-3 text-left text-ui font-medium text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-ring aria-invalid:border-destructive',
            grand && 'h-12',
            !choisies.length && 'font-normal text-subtle-foreground',
            className,
          )}
        >
          <span className="truncate">{choisies.length ? choisies.map((o) => o.label).join(', ') : placeholder}</span>
          <ChevronDown className="size-[18px] shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </PopoverTrigger>
      {recherche ? (
        <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-64 p-0">
          <Command filter={filtreStrict}>
            <CommandInput placeholder={recherche} value={texte} onValueChange={setTexte} />
            <CommandList className="max-h-72">
              <CommandEmpty>{t('tableau.aucun')}</CommandEmpty>
              {groupes.map((g) => (
                <CommandGroup key={g || 'sans-groupe'} heading={g || undefined}>
                  {options
                    .filter((o) => (o.groupe ?? '') === g)
                    .map((o) => (
                      <CommandItem key={o.value} value={valeurCherchee(`${o.label} ${o.groupe ?? ''}`, o.value, o.motsCles)} onSelect={() => basculer(o.value)} className="min-h-10 gap-2.5">
                        <Checkbox checked={valeurs.includes(o.value)} tabIndex={-1} aria-hidden className="pointer-events-none" />
                        <NomTrouve libelle={o.label} motsCles={o.motsCles} texte={texte} />
                      </CommandItem>
                    ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      ) : (
        <PopoverContent align="start" className="max-h-72 w-(--radix-popover-trigger-width) overflow-y-auto p-1.5">
          {options.map((o) => (
            <label key={o.value} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-sm text-foreground hover:bg-accent">
              <Checkbox checked={valeurs.includes(o.value)} onCheckedChange={() => basculer(o.value)} />
              {o.label}
            </label>
          ))}
        </PopoverContent>
      )}
    </Popover>
  )
}

/**
 * Plusieurs valeurs libres en étiquettes (métiers recherchés, spécialités,
 * compétences) : chacune est une puce qu'une croix retire ; le champ et
 * « Ajouter » (ou Entrée) en ajoutent une. Une valeur déjà là n'est pas reprise ;
 * ce qui reste écrit dans le champ est ajouté quand on le quitte.
 */
export function ListeEtiquettes({ id, valeurs, onChange, placeholder, invalide, maxLength = 80 }: { id?: string; valeurs: string[]; onChange: (valeurs: string[]) => void; placeholder: string; invalide?: boolean; maxLength?: number }) {
  const { t } = useTranslation()
  const [texte, setTexte] = useState('')
  const ajouter = () => {
    const v = texte.trim()
    setTexte('')
    if (v && !valeurs.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...valeurs, v])
  }
  return (
    <div className="flex flex-col gap-2">
      {valeurs.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {valeurs.map((v) => (
            <li key={v}>
              <Button type="button" variant="outline" size="sm" aria-label={t('formulaire.retirerEtiquette', { nom: v })} onClick={() => onChange(valeurs.filter((x) => x !== v))}>
                {v}
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-2">
        <Input
          id={id}
          value={texte}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={invalide || undefined}
          aria-describedby={invalide && id ? `${id}-erreur` : undefined}
          onChange={(e) => setTexte(e.target.value)}
          onBlur={ajouter}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            ajouter()
          }}
          className="min-w-0 flex-1"
        />
        <Button type="button" variant="outline" onClick={ajouter}>
          {t('formulaire.ajouter')}
        </Button>
      </div>
    </div>
  )
}

/**
 * Une pièce à joindre (canevas : document d'un accord, certificat du NIU) :
 * icône, titre avec astérisque, formats acceptés ou nom du fichier choisi,
 * « Importer » (ou « Remplacer ») qui ouvre le choix du fichier.
 */
export function PieceAJoindre({
  titre,
  requis = true,
  aide,
  nomFichier,
  erreur,
  onFichier,
  onVoir,
  accept = '.pdf,.jpg,.jpeg,.png',
}: {
  titre: string
  requis?: boolean
  /** Les formats acceptés (« PDF, JPG ou PNG (max. 3 Mo) »), montrés tant qu'aucun fichier n'est choisi. */
  aide: string
  /** Le fichier choisi ou déjà joint (« nom · taille »). */
  nomFichier?: string
  erreur?: string
  onFichier: (f: File) => void
  /** Ouvrir le document déjà joint. */
  onVoir?: () => void
  accept?: string
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-1.5">
      <div className={cn('flex flex-wrap items-center gap-3 rounded-lg border bg-muted px-3.5 py-3', erreur ? 'border-destructive' : 'border-transparent')}>
        <FileText className="size-5 shrink-0 text-primary" aria-hidden />
        <span className="flex min-w-0 flex-[1_1_160px] flex-col gap-0.5">
          <b className="text-sm text-foreground">
            {titre}
            {requis && <span className="ml-1 text-destructive">*</span>}
          </b>
          <span className="truncate text-xs font-medium text-muted-foreground">{nomFichier ?? aide}</span>
        </span>
        {onVoir && (
          <Button type="button" variant="ghost" size="icon-sm" onClick={onVoir} aria-label={t('formulaire.pieces.voir')} className="text-primary">
            <Eye className="size-5" aria-hidden />
          </Button>
        )}
        <Button asChild variant="outline" size="md" className="cursor-pointer focus-within:outline-2 focus-within:outline-ring">
          <label>
            <Upload aria-hidden />
            {nomFichier ? t('formulaire.pieces.remplacer') : t('formulaire.pieces.importer')}
            {/* En erreur, le champ est marqué : un envoi refusé descend jusqu'à lui (`allerALErreur`). */}
            <EntreeFichier
              accept={accept}
              className="sr-only"
              aria-invalid={erreur ? true : undefined}
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) onFichier(f)
              }}
            />
          </label>
        </Button>
      </div>
      {erreur && <p className="text-xs font-semibold text-destructive">{erreur}</p>}
    </div>
  )
}

/** L'encadré bleu pâle du canevas (« conseil ») : un titre en gras s'il y en a un, puis le texte. */
export function Conseil({ titre, children }: { titre?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-2.5 gap-y-1.5 rounded-md bg-primary-soft px-3.5 py-3 text-sm text-primary-strong">
      {titre && <b>{titre}</b>}
      <span>{children}</span>
    </div>
  )
}

/**
 * Le pied d'un formulaire (comme le FormFooter d'Autopia) : collé en bas de
 * l'écran tant que le formulaire défile, il reprend sa place à la fin. À sa
 * place, rien que les boutons ; collé, une bande blanche légère, séparée par
 * un filet (`useColleEnBas`). Sur téléphone, boutons en pleine largeur, le
 * principal en haut ; sur ordinateur, à droite.
 * `debut` : ce qui se pose à gauche (« Enregistré »). La bulle d'aide remonte
 * au-dessus quand il est à l'écran (`data-pied-formulaire`).
 * `modifie` : des modifications ne sont pas enregistrées ; changer d'onglet ou
 * de page (ou fermer l'onglet du navigateur) demande alors confirmation.
 * `garderSur` : début d'adresse où la saisie reste gardée (onglets d'un même
 * formulaire) ; y aller ne demande rien.
 */
export function PiedFormulaire({ children, debut, className, modifie = false, garderSur }: { children: ReactNode; debut?: ReactNode; className?: string; modifie?: boolean; garderSur?: string }) {
  const { t } = useTranslation()
  const { ref, colle } = useColleEnBas<HTMLDivElement>()
  const blocage = useBlocker({
    shouldBlockFn: ({ next }) => modifie && !(garderSur && next.pathname.startsWith(garderSur)),
    enableBeforeUnload: () => modifie,
    withResolver: true,
  })
  return (
    <>
      <div
        ref={ref}
        data-pied-formulaire=""
        data-colle={colle || undefined}
        className={cn(
          'sticky -bottom-px z-20 flex flex-col-reverse gap-2 border-t border-transparent px-4 py-3 transition-colors duration-150 motion-reduce:transition-none *:w-full',
          'lg:flex-row lg:flex-wrap lg:items-center lg:justify-end lg:px-0 lg:*:w-auto',
          colle && 'border-border bg-card/95 backdrop-blur',
          className,
        )}
      >
        {debut && <span className="lg:mr-auto">{debut}</span>}
        {children}
      </div>
      <AlertDialog open={blocage.status === 'blocked'} onOpenChange={(ouverte) => !ouverte && blocage.status === 'blocked' && blocage.reset()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('formulaire.quitter.titre')}</AlertDialogTitle>
            <AlertDialogDescription>{t('formulaire.quitter.texte')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('formulaire.quitter.rester')}</AlertDialogCancel>
            <AlertDialogAction variant="destructive-solid" onClick={() => blocage.status === 'blocked' && blocage.proceed()}>
              {t('formulaire.quitter.quitter')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
