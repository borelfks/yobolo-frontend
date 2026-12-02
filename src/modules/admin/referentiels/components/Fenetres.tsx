import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/shared/shadcn/dialog'
import { Input } from '@/shared/shadcn/input'
import { Label } from '@/shared/shadcn/label'

/** Position et forme des fenêtres du canevas : 560 px, en haut de l'écran (72 px), 20 px de marge. */
const FORME = 'top-[72px] max-h-[calc(100dvh-88px)] translate-y-0 gap-3.5 overflow-y-auto p-5 sm:max-w-[560px]'

/**
 * Une fenêtre de saisie du canevas (« Ajouter un lieu », « Renommer un lieu ») :
 * titre de 20 px, croix, champs, puis « Annuler » et le bouton qui valide.
 * Entrée valide aussi le formulaire.
 */
export function FenetreSaisie({
  ouverte,
  onFermer,
  titre,
  libelleValider,
  onValider,
  enCours = false,
  validerDesactive = false,
  children,
}: {
  ouverte: boolean
  onFermer: () => void
  titre: string
  libelleValider: string
  onValider: () => void
  enCours?: boolean
  validerDesactive?: boolean
  children: ReactNode
}) {
  const { t } = useTranslation('admin-referentiels')
  return (
    <Dialog open={ouverte} onOpenChange={(o) => !o && onFermer()}>
      <DialogContent className={FORME} aria-describedby={undefined}>
        <DialogTitle className="pr-10 text-xl leading-snug font-extrabold">{titre}</DialogTitle>
        <form
          noValidate
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault()
            onValider()
          }}
        >
          {children}
          <DialogFooter className="flex-row flex-wrap justify-end">
            <Button type="button" variant="outline" onClick={onFermer}>
              {t('annuler')}
            </Button>
            <Button type="submit" loading={enCours} disabled={validerDesactive}>
              {libelleValider}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Une fenêtre de confirmation d'une action qui retire quelque chose (« Désactiver un lieu », « Supprimer »). */
export function FenetreConfirmation({
  ouverte,
  onFermer,
  titre,
  texte,
  libelleValider,
  onValider,
}: {
  ouverte: boolean
  onFermer: () => void
  titre: string
  texte: string
  libelleValider: string
  onValider: () => void
}) {
  const { t } = useTranslation('admin-referentiels')
  return (
    <AlertDialog open={ouverte} onOpenChange={(o) => !o && onFermer()}>
      <AlertDialogContent className={FORME}>
        <AlertDialogTitle className="text-xl leading-snug font-extrabold">{titre}</AlertDialogTitle>
        <AlertDialogDescription className="text-sm text-foreground-soft">{texte}</AlertDialogDescription>
        <AlertDialogFooter className="flex-row flex-wrap justify-end">
          <AlertDialogCancel>{t('annuler')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive-solid" onClick={onValider}>
            {libelleValider}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Un champ texte d'une fenêtre : étiquette (astérisque rouge si obligatoire), champ, erreur dessous. */
export function ChampFenetre({
  id,
  libelle,
  valeur,
  onChange,
  placeholder,
  erreur,
  obligatoire = false,
}: {
  id: string
  libelle: string
  valeur: string
  onChange: (valeur: string) => void
  placeholder?: string
  erreur?: string
  obligatoire?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        <span>
          {libelle}
          {obligatoire && (
            <span aria-hidden className="ml-1 text-destructive">
              *
            </span>
          )}
        </span>
      </Label>
      <Input
        id={id}
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={obligatoire}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={erreur ? `${id}-erreur` : undefined}
        autoComplete="off"
      />
      {erreur && (
        <p id={`${id}-erreur`} role="alert" className="text-meta font-semibold text-destructive-hover">
          {erreur}
        </p>
      )}
    </div>
  )
}

/** L'encadré bleu pâle du canevas (« conseil ») : un titre en gras facultatif, puis le texte. */
export function Conseil({ titre, children }: { titre?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-2.5 gap-y-1.5 rounded-md bg-primary-soft px-3.5 py-3 text-sm text-primary-strong">
      {titre && <b>{titre}</b>}
      <span>{children}</span>
    </div>
  )
}
