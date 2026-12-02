import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/shadcn/button'
import { Label } from '@/shared/shadcn/label'

/** Un champ des paramètres : étiquette, le champ, puis le message d'erreur (rouge) sous le champ. */
export function Champ({ id, label, erreur, obligatoire, children }: { id: string; label: string; erreur?: string; obligatoire?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {obligatoire && <span className="text-destructive">*</span>}
      </Label>
      {children}
      {erreur && (
        <span id={`${id}-erreur`} className="text-meta font-semibold text-destructive">
          {erreur}
        </span>
      )}
    </div>
  )
}

/** La grille des champs : deux colonnes sur ordinateur, une sur téléphone. */
export function GrilleChamps({ children }: { children: ReactNode }) {
  return <div className="grid gap-3.5 md:grid-cols-2">{children}</div>
}

/**
 * Le pied d'un formulaire des paramètres (Mon compte, Notifications,
 * Préférences, Plateforme) : « Annuler » et « Enregistrer les modifications »,
 * à droite sur ordinateur, en pleine largeur sur une bande blanche sur téléphone.
 */
export function PiedFormulaire({ onAnnuler, enCours }: { onAnnuler: () => void; enCours: boolean }) {
  const { t } = useTranslation('admin-parametres')
  return (
    <div className="flex flex-col-reverse gap-2 border-y border-border bg-card p-4 md:flex-row md:flex-wrap md:justify-end md:border-0 md:bg-transparent md:p-0">
      <Button type="button" variant="outline" className="w-full md:w-auto" onClick={onAnnuler} disabled={enCours}>
        {t('pied.annuler')}
      </Button>
      <Button type="submit" className="w-full md:w-auto" loading={enCours}>
        {t('pied.enregistrer')}
      </Button>
    </div>
  )
}
