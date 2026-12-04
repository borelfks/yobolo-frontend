import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'

/** La grille des champs : deux colonnes sur ordinateur, une sur téléphone. */
export function GrilleChamps({ children }: { children: ReactNode }) {
  return <div className="grid gap-3.5 md:grid-cols-2">{children}</div>
}

/**
 * Le pied d'un formulaire des paramètres (Mon compte, Notifications,
 * Préférences, Plateforme) : « Annuler » et « Enregistrer les modifications »,
 * grisés tant que rien n'a changé (`modifie`).
 */
export function PiedParametres({ onAnnuler, enCours, modifie }: { onAnnuler: () => void; enCours: boolean; modifie: boolean }) {
  const { t } = useTranslation('admin-parametres')
  return (
    <PiedFormulaire modifie={modifie}>
      <Button type="button" variant="outline" onClick={onAnnuler} disabled={enCours || !modifie}>
        {t('pied.annuler')}
      </Button>
      <Button type="submit" loading={enCours} disabled={!modifie}>
        {t('pied.enregistrer')}
      </Button>
    </PiedFormulaire>
  )
}
