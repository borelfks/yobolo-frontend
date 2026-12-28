import { useTranslation } from 'react-i18next'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'

/**
 * « Se déconnecter ? » (demande du 2026-12-28 : « les déconnexions doivent
 * avoir un modal de confirmation ») : la même fenêtre pour toutes les sorties
 * (menu du compte, menu « Mon compte », administration, « Publier une offre »
 * avec son propre `texte`). `onConfirmer`
 * déconnecte vraiment ; « Annuler » garde la session.
 */
export function ConfirmerDeconnexion({ ouverte, onFermer, onConfirmer, texte }: { ouverte: boolean; onFermer: () => void; onConfirmer: () => void; /** Un message propre au cas (« Publier une offre ») ; sinon le message commun. */ texte?: string }) {
  const { t } = useTranslation('common', { keyPrefix: 'deconnexion' })
  return (
    <AlertDialog open={ouverte} onOpenChange={(o) => !o && onFermer()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('titre')}</AlertDialogTitle>
          <AlertDialogDescription>{texte ?? t('texte')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('annuler')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive-solid" onClick={onConfirmer}>
            {t('confirmer')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
