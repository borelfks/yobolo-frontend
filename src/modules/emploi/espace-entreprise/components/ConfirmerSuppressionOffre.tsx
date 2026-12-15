import { useTranslation } from 'react-i18next'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import type { Offre } from '@/shared/types'

/** « Supprimer l'offre ? » : l'offre et ses candidatures (`recues`) disparaissent ; on ne peut pas revenir en arrière. */
export function ConfirmerSuppressionOffre({ offre, recues, onFermer, onSupprimer }: { offre: Offre | null; recues: number; onFermer: () => void; onSupprimer: (o: Offre) => void }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'offres' })
  return (
    <AlertDialog open={!!offre} onOpenChange={(o) => !o && onFermer()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('confirmer.titre')}</AlertDialogTitle>
          <AlertDialogDescription>{offre && t('confirmer.texte', { offre: offre.titre, count: recues })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('confirmer.annuler')}</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive hover:bg-destructive-hover"
            onClick={() => {
              if (offre) onSupprimer(offre)
              onFermer()
            }}
          >
            {t('confirmer.supprimer')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
