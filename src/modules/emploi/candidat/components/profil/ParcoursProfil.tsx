import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CircleCheck, Clock, FileText, MoreVertical, Pencil, Plus, Trash2, type LucideIcon } from 'lucide-react'
import { ACCEPTE, TYPES_ACCEPTES } from '@/modules/emploi/candidat/candidatProfil'
import { PieceAJoindre } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import type { JustificatifPro } from '@/shared/types'
import { TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'

/** La taille d'un fichier, lisible (« 340 Ko »). */
const taille = (o: number) => (o >= 1024 * 1024 ? `${(o / 1024 / 1024).toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.round(o / 1024))} Ko`)

/**
 * Le justificatif d'une formation ou d'une expérience, joint en l'ajoutant
 * (image du client, 2026-12-30) : vérifié par YIBOLO (il ne se change plus),
 * déjà joint (« Remplacer »), ou à choisir. Le fichier est remis à la fenêtre,
 * enregistré avec elle.
 */
export function ChampJustificatif({ titre, existant, fichier, onFichier }: { titre: string; existant?: JustificatifPro; fichier?: File; onFichier: (f: File) => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.parcoursCartes' })
  if (existant?.verifie && !fichier)
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted px-3.5 py-3">
        <FileText className="size-5 shrink-0 text-primary" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="text-sm text-foreground">{titre}</b>
          <span className="text-meta [overflow-wrap:anywhere] text-muted-foreground">{existant.nom}</span>
        </span>
        <Badge variant="green" className="gap-1">
          <CircleCheck className="size-3.5" aria-hidden />
          {t('verifie')}
        </Badge>
      </div>
    )
  return (
    <PieceAJoindre
      titre={titre}
      requis={false}
      aide={t('formats')}
      accept={ACCEPTE}
      nomFichier={fichier ? `${fichier.name} · ${taille(fichier.size)}` : existant ? `${existant.nom} · ${taille(existant.taille)}` : undefined}
      onFichier={(f) => {
        if (!TYPES_ACCEPTES.includes(f.type)) return void toast.error(t('erreurs.type'))
        if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.taille'))
        onFichier(f)
      }}
    />
  )
}

/** L'état du justificatif sur une carte : « Diplôme (justificatif) : Vérifié », « En vérification » ou « À joindre ». */
export function EtatJustificatif({ libelle, j }: { libelle: string; j?: JustificatifPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.parcoursCartes' })
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <FileText className="size-4 shrink-0" aria-hidden />
      {libelle}
      {j ? (
        <Badge variant={j.verifie ? 'green' : 'amber'} className="gap-1">
          {j.verifie ? <CircleCheck className="size-3.5" aria-hidden /> : <Clock className="size-3.5" aria-hidden />}
          {j.verifie ? t('verifie') : t('enVerification')}
        </Badge>
      ) : (
        <Badge variant="gray">{t('aJoindre')}</Badge>
      )}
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
