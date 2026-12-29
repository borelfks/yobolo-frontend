import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useMonEcole, useSession } from '@/modules/compte/auth/hooks/useSession'
import { useParametres } from '@/data/hooks'
import { Switch } from '@/shared/shadcn/switch'
import { cn } from '@/shared/utils/cn'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { ListeNotifications } from '@/shared/blocs/Notifications'
import { ROUTES } from '@/shared/utils/routes'
import { useReglages } from '@/modules/compte/auth/hooks/useReglages'
import { sousCles } from '@/modules/ecole/espace-pro/proData'
import { CANAUX_NOTIFICATION, SUJETS_NOTIFICATION_ECOLE, cleNotificationEcole, preferenceEcole } from '@/shared/utils/notifications'

/** Le tableau des réglages : le sujet, puis une colonne par canal. */
const COLONNES = 'grid grid-cols-[minmax(0,1fr)_repeat(2,56px)] items-center gap-x-1 sm:grid-cols-[minmax(0,1fr)_repeat(2,72px)]'

/**
 * 7.3 Notifications : la liste (la même que celle des autres comptes) et un petit lien vers leurs
 * réglages, rangés dans Préférences (demande du 2026-12-28).
 */
export function Notifications() {
  const { account } = useSession()
  if (!account) return null
  return <ListeNotifications compteId={account.id} adresse={ROUTES.pro.settings('notifications')} reglages={ROUTES.pro.settings('preferences')} />
}

/** « Paramètres de notifications » de l'école (onglet Préférences) : par sujet et par canal, enregistrés tout de suite. */
export function ReglagesNotificationsEcole() {
  const { t } = useTranslation('pro', { keyPrefix: 'parametres.notifications' })
  const { ecole } = useMonEcole()
  const reglages = useReglages('notifications')
  const valeurs = sousCles('notifications', useParametres(ecole.id))
  return (
    <>
      <CartePro titre={t('reglages')} description={t('reglagesAide')}>
        <div role="table" aria-label={t('reglages')}>
          <div role="row" className={cn(COLONNES, 'pb-1 text-xs font-bold text-muted-foreground')}>
            <span role="columnheader">{t('sujet')}</span>
            {CANAUX_NOTIFICATION.map((c) => (
              <span key={c} role="columnheader" className="text-center">
                {t(`canaux.${c}`)}
              </span>
            ))}
          </div>
          {SUJETS_NOTIFICATION_ECOLE.map((sujet) => {
            const titre = t(`sujets.${sujet}.titre`)
            return (
              <div key={sujet} role="row" className={cn(COLONNES, 'border-t border-border py-3')}>
                <span role="rowheader" className="flex min-w-0 flex-col gap-0.5">
                  <b className="text-sm text-foreground">{titre}</b>
                  <span className="text-xs text-muted-foreground">{t(`sujets.${sujet}.aide`)}</span>
                </span>
                {CANAUX_NOTIFICATION.map((canal) => (
                  <span key={canal} role="cell" className="grid place-items-center">
                    <Switch
                      checked={preferenceEcole(valeurs, sujet, canal)}
                      aria-label={`${titre} : ${t(`canaux.${canal}`)}`}
                      onCheckedChange={async (v) => {
                        await reglages.enregistrer({ [cleNotificationEcole(sujet, canal)]: v })
                        toast.success(t(v ? 'alerteActivee' : 'alerteDesactivee'))
                      }}
                    />
                  </span>
                ))}
              </div>
            )
          })}
        </div>
        <div className="flex flex-col gap-1 border-t border-border pt-2 text-meta text-muted-foreground">
          <span className="[overflow-wrap:anywhere]">{t('smsA', { numero: ecole.telephone })}</span>
          <span className="[overflow-wrap:anywhere]">{t('emailA', { email: ecole.email })}</span>
        </div>
      </CartePro>
    </>
  )
}
