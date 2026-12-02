import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/shared/shadcn/dialog'

/**
 * Fenêtre de lecture d'un contenu (« Voir la publication », « Voir sur la
 * page », « Voir le contenu ») : qui et quand, puis le texte en entier.
 */
export function ApercuContenu({ ouverte, onOpenChange, titre, qui, texte, details }: { ouverte: boolean; onOpenChange: (o: boolean) => void; titre: string; qui: string; texte: string; details?: ReactNode }) {
  return (
    <Dialog open={ouverte} onOpenChange={onOpenChange}>
      <DialogContent className="gap-3.5 p-5 sm:max-w-[560px]">
        <DialogTitle className="pr-10 text-xl font-extrabold">{titre}</DialogTitle>
        <DialogDescription className="font-semibold text-foreground">{qui}</DialogDescription>
        {details}
        <div className="max-h-[50vh] overflow-y-auto rounded-md bg-background px-3.5 py-3 text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">{texte}</div>
        <DialogFooter showCloseButton className="flex-row justify-end" />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Demande de confirmation avant une action définitive ou lourde (supprimer un
 * contenu, suspendre un auteur) : titre, texte, « Annuler » et le bouton rouge.
 */
export function Confirmation({
  ouverte,
  onOpenChange,
  titre,
  texte,
  action,
  onConfirmer,
}: {
  ouverte: boolean
  onOpenChange: (o: boolean) => void
  titre: string
  texte: string
  action: string
  onConfirmer: () => Promise<boolean>
}) {
  const { t } = useTranslation('admin-moderation')
  const [envoi, setEnvoi] = useState(false)
  const confirmer = async () => {
    setEnvoi(true)
    const ok = await onConfirmer()
    setEnvoi(false)
    if (ok) onOpenChange(false)
  }
  return (
    <AlertDialog open={ouverte} onOpenChange={onOpenChange}>
      <AlertDialogContent className="gap-3.5 p-5 sm:max-w-[480px]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl font-extrabold">{titre}</AlertDialogTitle>
          <AlertDialogDescription>{texte}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-row flex-wrap justify-end">
          <AlertDialogCancel>{t('actions.annuler')}</AlertDialogCancel>
          {/* Pas d'AlertDialogAction : la fenêtre reste ouverte tant que l'enregistrement n'a pas abouti. */}
          <Button variant="destructive-solid" loading={envoi} onClick={() => void confirmer()}>
            {action}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
