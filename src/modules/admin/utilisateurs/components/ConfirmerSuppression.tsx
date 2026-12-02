import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { useActionsCompte, type CibleCompte } from '@/modules/admin/utilisateurs/hooks/useActionsCompte'

/** Confirmation de « Supprimer le compte » (définitif). `apres` : ce qui suit une suppression réussie (retour à la liste). */
export function ConfirmerSuppression({ cible, ouverte, surChangement, apres }: { cible: CibleCompte; ouverte: boolean; surChangement: (ouverte: boolean) => void; apres?: () => void }) {
  const { t } = useTranslation('admin-utilisateurs')
  const { supprimer } = useActionsCompte()
  const [envoi, setEnvoi] = useState(false)

  const confirmer = async () => {
    setEnvoi(true)
    const ok = await supprimer(cible)
    setEnvoi(false)
    if (!ok) return
    surChangement(false)
    apres?.()
  }

  return (
    <AlertDialog open={ouverte} onOpenChange={surChangement}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl font-extrabold">{t('suppression.titre', { nom: cible.nom })}</AlertDialogTitle>
          <AlertDialogDescription>{t('suppression.texte')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('annuler')}</AlertDialogCancel>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void confirmer()}>
            {t('actions.supprimer')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
