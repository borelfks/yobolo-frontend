import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { LANGUES, langueActive } from '@/i18n'
import { Button } from '@/shared/shadcn/button'
import { Switch } from '@/shared/shadcn/switch'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { CartePro, LigneReglage } from '@/shared/blocs/BlocsPro'
import { useReglages } from '@/modules/compte/auth/hooks/useReglages'
import { PiedFormulaire } from '@/shared/blocs/Formulaire'
import { ReglagesNotificationsEcole } from '@/modules/ecole/espace-pro/components/parametres/Notifications'

const VISIBILITE = ['contacts', 'adresse', 'avis'] as const

/** 7.4 Préférences : visibilité de la fiche (Enregistrer), paramètres de notifications et langue (tout de suite). */
export function Preferences() {
  const { t, i18n } = useTranslation('pro', { keyPrefix: 'parametres.preferences' })
  const { t: tp } = useTranslation('pro')
  const { t: tc } = useTranslation('common')
  const id = useId()
  const r = useReglages('preferences')
  return (
    <>
      <CartePro titre={t('visibilite')}>
        <div>
          {VISIBILITE.map((v) => (
            <LigneReglage key={v} id={`${id}-${v}`} titre={t(`visibilites.${v}.titre`)} aide={t(`visibilites.${v}.aide`)}>
              <Switch checked={r.oui(`visibilite.${v}`, true)} onCheckedChange={(x) => r.changer(`visibilite.${v}`, x, true)} aria-labelledby={`${id}-${v}`} />
            </LigneReglage>
          ))}
        </div>
      </CartePro>
      <ReglagesNotificationsEcole />
      <CartePro titre={t('langue')}>
        <ToggleGroup type="single" variant="outline" size="lg" value={langueActive(i18n.language)} onValueChange={(v) => v && void i18n.changeLanguage(v)} aria-label={t('langue')} className="flex-wrap">
          {LANGUES.map((l) => (
            <ToggleGroupItem key={l.code} value={l.code}>
              {tc(l.libelleCle)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CartePro>
      <PiedFormulaire modifie={r.modifie}>
        <Button variant="outline" disabled={!r.modifie} onClick={() => (r.annuler(), toast(tp('commun.annule')))}>
          {tp('commun.annuler')}
        </Button>
        <Button disabled={!r.modifie} onClick={async () => { await r.enregistrer(); toast.success(tp('commun.enregistre')) }}>{tp('commun.enregistrerModifications')}</Button>
      </PiedFormulaire>
    </>
  )
}
