import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CircleCheck, Clock, FileText, MoreVertical, Paperclip, Pencil, Plus, Trash2, Upload, type LucideIcon } from 'lucide-react'
import { ACCEPTE, PIECES_PAR_ELEMENT, TYPES_ACCEPTES } from '@/modules/emploi/candidat/candidatProfil'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { LignePiece } from '@/modules/emploi/candidat/components/profil/LignePiece'
import { cn } from '@/shared/utils/cn'
import { Badge } from '@/shared/shadcn/badge'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import type { JustificatifPro } from '@/shared/types'
import { TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'

/**
 * Les documents d'une formation, d'une expérience ou d'un projet, joints en
 * l'ajoutant (plusieurs, 5 au plus, 2026-12-30) : ceux déjà envoyés ou
 * vérifiés, verrouillés ; ceux choisis, dans la rangée des pièces de
 * l'application (`LignePiece` : Voir, Remplacer, Supprimer) ; puis une zone en
 * pointillés où l'on glisse ou choisit un ou plusieurs documents. Les fichiers
 * sont remis à la fenêtre, enregistrés avec elle.
 */
export function ChampJustificatif({ titre, existants, fichiers, onFichiers, requis = false, erreur }: { titre: string; existants: JustificatifPro[]; fichiers: File[]; onFichiers: (f: File[]) => void; /** Au moins un (une formation, 2026-12-30) : l'astérisque rouge. */ requis?: boolean; /** Le message sous la zone quand il manque. */ erreur?: string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.parcoursCartes' })
  const [survol, setSurvol] = useState(false)
  const place = PIECES_PAR_ELEMENT - existants.length - fichiers.length
  const valide = (f: File) => {
    if (!TYPES_ACCEPTES.includes(f.type)) return void toast.error(t('erreurs.type'))
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.taille'))
    return true
  }
  const ajouter = (liste?: FileList | null) => {
    const choisis = [...(liste ?? [])].filter((f) => valide(f))
    if (choisis.length > place) toast.error(t('erreurs.nombre', { max: PIECES_PAR_ELEMENT }))
    if (choisis.length) onFichiers([...fichiers, ...choisis.slice(0, Math.max(0, place))])
  }
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-bold text-foreground">
        {titre} {requis ? <span className="text-destructive">*</span> : <span className="font-normal text-muted-foreground">{t('facultatif')}</span>}
      </span>
      {existants.map((j) => (
        <LignePiece key={j.id} piece={{ ...j }} verrou={j.verifie ? 'verifie' : 'envoye'} onRemplacer={() => {}} onSupprimer={() => {}} />
      ))}
      {fichiers.map((f, k) => (
        <LignePiece
          key={`${f.name}-${k}`}
          piece={{ id: `nouveau-${k}`, categorie: 'diplome', nom: f.name, taille: f.size, fichier: f }}
          onRemplacer={(n) => n && valide(n) && onFichiers(fichiers.map((x, i) => (i === k ? n : x)))}
          onSupprimer={() => onFichiers(fichiers.filter((_, i) => i !== k))}
        />
      ))}
      {place > 0 && (
        <label
          onDragOver={(ev) => {
            ev.preventDefault()
            setSurvol(true)
          }}
          onDragLeave={() => setSurvol(false)}
          onDrop={(ev) => {
            ev.preventDefault()
            setSurvol(false)
            ajouter(ev.dataTransfer.files)
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-2 border-dashed text-center transition-colors focus-within:outline-2 focus-within:outline-ring motion-reduce:transition-none',
            existants.length + fichiers.length ? 'px-4 py-3' : 'px-4 py-5',
            survol ? 'border-primary bg-primary-wash' : erreur ? 'border-destructive bg-card' : 'border-input bg-card hover:border-primary hover:bg-primary-wash',
          )}
        >
          <span className="grid size-10 place-items-center rounded-full bg-primary-tint text-primary">
            <Upload className="size-5" aria-hidden />
          </span>
          <span className="text-sm text-foreground">
            {existants.length + fichiers.length ? t('glisserAutre') : t('glisser')} <span className="font-bold text-primary underline">{t('choisir')}</span>
          </span>
          <span className="text-meta text-muted-foreground">{t('formats', { max: PIECES_PAR_ELEMENT })}</span>
          <EntreeFichier
            accept={ACCEPTE}
            multiple
            className="sr-only"
            aria-label={titre}
            aria-invalid={erreur ? true : undefined}
            onChange={(ev) => {
              ajouter(ev.target.files)
              ev.target.value = ''
            }}
          />
        </label>
      )}
      {erreur && <p className="text-xs font-semibold text-destructive">{erreur}</p>}
    </div>
  )
}

/** L'état des justificatifs sur une carte : « Diplôme (justificatif) : Vérifié », « En vérification » ou « À joindre », et leur nombre s'il y en a plusieurs. */
export function EtatJustificatif({ libelle, pieces }: { libelle: string; pieces: JustificatifPro[] }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.parcoursCartes' })
  const verifies = pieces.length > 0 && pieces.every((j) => j.verifie)
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <FileText className="size-4 shrink-0" aria-hidden />
      {pieces.length > 1 ? t('nombreDocuments', { libelle, count: pieces.length }) : libelle}
      {pieces.length ? (
        <Badge variant={verifies ? 'green' : 'amber'} className="gap-1">
          {verifies ? <CircleCheck className="size-3.5" aria-hidden /> : <Clock className="size-3.5" aria-hidden />}
          {verifies ? t('verifie') : t('enVerification')}
        </Badge>
      ) : (
        <Badge variant="gray">{t('aJoindre')}</Badge>
      )}
    </span>
  )
}

/** Les pièces jointes d'une expérience ou d'un projet, sur sa carte : « Pièce jointe : rapport.pdf », « Pièces jointes (2) : … » (rien sans pièce). */
export function MentionPiece({ pieces }: { pieces: JustificatifPro[] }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.parcoursCartes' })
  if (!pieces.length) return null
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-meta text-muted-foreground">
      <Paperclip className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 [overflow-wrap:anywhere]">{t('piecesJointes', { count: pieces.length, noms: pieces.map((j) => j.nom).join(', ') })}</span>
    </span>
  )
}

/** Une rubrique du parcours (image du client) : l'icône bleue, le titre, une aide, les cartes, puis « Ajouter … ». */
export function SectionParcours({ icone: Icone, titre, aide, ajouter, onAjouter, niveau = 3, children }: { icone: LucideIcon; titre: string; aide?: string; ajouter: string; /** Absent : en lecture seule. */ onAjouter?: () => void; /** Le niveau de son titre (2 : directement dans l'onglet). */ niveau?: 2 | 3; children: ReactNode[] }) {
  const Titre = niveau === 2 ? 'h2' : 'h3'
  return (
    <div className="flex flex-col gap-2.5 border-t border-border pt-4 first:border-t-0 first:pt-0">
      <Titre className="flex items-center gap-2 text-base font-bold text-foreground">
        <Icone className="size-5 shrink-0 text-primary" aria-hidden />
        {titre}
      </Titre>
      {children}
      {aide && <p className="text-meta text-muted-foreground">{aide}</p>}
      {onAjouter && (
        <Button type="button" variant="outline" size="sm" className="self-start bg-card" onClick={onAjouter}>
          <Plus aria-hidden />
          {ajouter}
        </Button>
      )}
    </div>
  )
}

/**
 * Une carte du parcours : l'icône, le titre (et une étiquette), une ligne
 * dessous, les informations avec leurs icônes, puis le reste (les tâches
 * réalisées) ; « ⋮ » ouvre un menu « Modifier » ou « Supprimer » (avec
 * confirmation ; demande du 2026-12-30).
 */
export function CarteParcours({ icone: Icone, titre, etiquette, sousTitre, infos, children, onModifier, onSupprimer }: { icone: LucideIcon; titre: string; etiquette?: string; sousTitre?: string; infos: ReactNode[]; children?: ReactNode; onModifier?: () => void; onSupprimer?: () => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.parcoursCartes' })
  const [confirmer, setConfirmer] = useState(false)
  return (
    <article className="flex gap-3 rounded-lg border border-border bg-card p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-tint text-primary">
        <Icone className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <b className="text-sm [overflow-wrap:anywhere] text-foreground">{titre}</b>
          {etiquette && <Badge variant="blue">{etiquette}</Badge>}
        </span>
        {sousTitre && <span className="text-meta [overflow-wrap:anywhere] text-foreground-soft">{sousTitre}</span>}
        {infos.length > 0 && <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-muted-foreground">{infos}</span>}
        {children}
      </div>
      {(onModifier || onSupprimer) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" className="shrink-0" aria-label={t('actions', { nom: titre })}>
              <MoreVertical aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-40">
            {onModifier && (
              <DropdownMenuItem onSelect={onModifier}>
                <Pencil aria-hidden />
                {t('modifier')}
              </DropdownMenuItem>
            )}
            {onSupprimer && (
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmer(true)}>
                <Trash2 aria-hidden />
                {t('supprimer')}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {onSupprimer && (
        <AlertDialog open={confirmer} onOpenChange={setConfirmer}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-xl font-extrabold">{t('confirmerTitre', { nom: titre })}</AlertDialogTitle>
              <AlertDialogDescription>{t('confirmerTexte')}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('garder')}</AlertDialogCancel>
              <AlertDialogAction variant="destructive-solid" onClick={onSupprimer}>
                {t('supprimer')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </article>
  )
}
