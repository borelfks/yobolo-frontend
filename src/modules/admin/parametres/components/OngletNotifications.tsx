import { useState, type FormEvent } from 'react'
import { aChange } from '@/shared/utils/modifications'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useCollection } from '@/data'
import { CarteSection } from '@/shared/blocs/Cartes'
import { useEstMobile } from '@/shared/hooks/useEstMobile'
import { Switch } from '@/shared/shadcn/switch'
import type { Administrateur } from '@/shared/types'
import { CANAUX, canauxDe, enregistrerReglages, type Canal, type CanauxNotification } from '@/modules/admin/parametres/reglagesAdmin'
import { PiedParametres } from './Formulaire'

const COLONNES = 'md:grid md:grid-cols-[minmax(0,1fr)_90px_90px] md:items-center md:gap-3'

/** Paramètres › Notifications : pour chaque sujet (table `preferencesNotifications`), Application · E-mail · SMS, enregistrés sur la ligne de l'administrateur. */
export function OngletNotifications({ moi }: { moi: Administrateur }) {
  const { t } = useTranslation('admin-parametres')
  const mobile = useEstMobile()
  const sujets = useCollection('preferencesNotifications')
  const depart = () => Object.fromEntries(sujets.map((s) => [s.id, canauxDe(moi, s.id)])) as Record<string, CanauxNotification>
  const [choix, setChoix] = useState(depart)
  const [enCours, setEnCours] = useState(false)

  const basculer = (sujet: string, canal: Canal, on: boolean) => setChoix((c) => ({ ...c, [sujet]: { ...(c[sujet] ?? canauxDe(moi, sujet)), [canal]: on } }))

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault()
    setEnCours(true)
    try {
      await enregistrerReglages(moi, { notifications: choix })
      toast.success(t('pied.succes'))
    } catch (err) {
      console.error(err)
      toast.error(t('pied.erreur'))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <form onSubmit={(e) => void enregistrer(e)} className="flex flex-col gap-2 md:gap-4">
      <CarteSection label={t('notifications.titre')}>
        <div className="flex flex-col gap-0.5">
          <h2 className="text-lg font-extrabold">{t('notifications.titre')}</h2>
          <p className="text-sm text-muted-foreground">{t('notifications.aide')}</p>
        </div>
        <div role="table" aria-label={t('notifications.titre')}>
          {!mobile && (
            <div role="row" className={`${COLONNES} border-t border-border pt-3 pb-2.5 text-xs font-bold tracking-[0.02em] text-muted-foreground uppercase`}>
              <span role="columnheader">{t('notifications.sujet')}</span>
              {CANAUX.map((c) => (
                <span role="columnheader" key={c} className="text-center">
                  {t(`notifications.canaux.${c}`)}
                </span>
              ))}
            </div>
          )}
          {sujets.map((s) => {
            const canaux = choix[s.id] ?? canauxDe(moi, s.id)
            return (
              <div role="row" key={s.id} className={`flex flex-col gap-2.5 border-t border-border py-3.5 md:py-3 ${COLONNES}`}>
                <span role="cell" className="flex min-w-0 flex-col gap-0.5">
                  <b className="text-ui">{s.nom}</b>
                  <span className="text-xs font-medium text-muted-foreground">{s.aide}</span>
                </span>
                {CANAUX.map((c) => (
                  <span role="cell" key={c} className="flex items-center justify-between text-sm md:justify-center">
                    {mobile && <span className="font-semibold text-muted-foreground">{t(`notifications.canaux.${c}`)}</span>}
                    <Switch checked={canaux[c]} onCheckedChange={(on) => basculer(s.id, c, on)} aria-label={t('notifications.aria', { sujet: s.nom, canal: t(`notifications.canaux.${c}`) })} />
                  </span>
                ))}
              </div>
            )
          })}
        </div>
      </CarteSection>
      <PiedParametres onAnnuler={() => setChoix(depart())} enCours={enCours} modifie={aChange(choix, depart())} />
    </form>
  )
}
