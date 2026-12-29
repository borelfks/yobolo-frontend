import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { LANGUES, langueActive } from '@/i18n'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CartePro, LigneReglage } from '@/shared/blocs/BlocsPro'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import { Lien } from '@/shared/ui/Lien'
import { Button } from '@/shared/shadcn/button'
import { Switch } from '@/shared/shadcn/switch'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { SujetNotification } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { CANAUX_NOTIFICATION, preferenceDe, SUJETS_NOTIFICATION, SUJETS_NOTIFICATION_ENTREPRISE, type CanalNotification } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

const COLONNES = 'grid grid-cols-[minmax(0,1fr)_repeat(2,56px)] items-center gap-x-1 sm:grid-cols-[minmax(0,1fr)_repeat(2,72px)]'

/**
 * Notifications (canevas) : pour chaque sujet, l'application, le SMS, l'e-mail.
 * Chaque bascule s'enregistre aussitôt dans `comptes`. `entreprise` : les sujets
 * d'une entreprise (Paramètres › Notifications de son espace).
 */
export function ReglagesNotifications({ entreprise = false, sujets }: { entreprise?: boolean; sujets?: readonly SujetNotification[] }) {
  const { t } = useTranslation('espace')
  const { account } = useSession()
  if (!account) return null
  const aUnEmail = account.identifiant.includes('@')
  const changer = async (sujet: SujetNotification, canal: CanalNotification, valeur: boolean) => {
    const suite = { ...account.preferencesNotifications, [sujet]: { ...preferenceDe(account, sujet), [canal]: valeur } }
    try {
      await data.update('comptes', account.id, { preferencesNotifications: suite })
      toast.success(t('parametres.notifications.enregistrees'), { id: 'preferences-notifications' })
    } catch {
      toast.error(t('parametres.notifications.echec'))
    }
  }
  return (
    <CartePro titre={t('parametres.notifications.reglages')} description={t('parametres.notifications.reglagesAide')}>
      <div role="table" aria-label={t('parametres.notifications.reglages')}>
        <div role="row" className={cn(COLONNES, 'pb-1 text-xs font-bold text-muted-foreground')}>
          <span role="columnheader">{t('parametres.notifications.sujet')}</span>
          {CANAUX_NOTIFICATION.map((c) => (
            <span key={c} role="columnheader" className="text-center">
              {t(`parametres.notifications.canaux.${c}`)}
            </span>
          ))}
        </div>
        {(entreprise ? SUJETS_NOTIFICATION_ENTREPRISE : (sujets ?? SUJETS_NOTIFICATION)).map((sujet) => {
          const pref = preferenceDe(account, sujet)
          const titre = entreprise ? t(`parametres.notifications.sujetsEntreprise.${sujet as (typeof SUJETS_NOTIFICATION_ENTREPRISE)[number]}.titre`) : t(`parametres.notifications.sujets.${sujet}.titre`)
          return (
            <div key={sujet} role="row" className={cn(COLONNES, 'border-t border-border py-3')}>
              <span role="rowheader" className="flex min-w-0 flex-col gap-0.5">
                <b className="text-sm">{titre}</b>
                <span className="text-xs text-muted-foreground">{entreprise ? t(`parametres.notifications.sujetsEntreprise.${sujet as (typeof SUJETS_NOTIFICATION_ENTREPRISE)[number]}.texte`) : t(`parametres.notifications.sujets.${sujet}.texte`)}</span>
              </span>
              {CANAUX_NOTIFICATION.map((canal) => {
                const indisponible = canal === 'email' && !aUnEmail
                return (
                  <span key={canal} role="cell" className="grid place-items-center">
                    <Switch
                      checked={pref[canal] && !indisponible}
                      disabled={indisponible}
                      aria-label={`${titre} : ${t(`parametres.notifications.canaux.${canal}`)}`}
                      onCheckedChange={(v) => void changer(sujet, canal, v)}
                    />
                  </span>
                )
              })}
            </div>
          )
        })}
      </div>
      <div className="flex flex-col gap-1 border-t border-border pt-2 text-meta text-muted-foreground">
        <span>{t('parametres.notifications.smsA', { numero: account.telephone })}</span>
        <span>{aUnEmail ? t('parametres.notifications.emailA', { email: account.identifiant }) : t('parametres.notifications.sansEmail')}</span>
      </div>
    </CartePro>
  )
}

/**
 * « Compte et accès » d'une personne, comme l'onglet Compte des paramètres de
 * l'école : sa photo, son nom, son téléphone, son e-mail (ils se modifient
 * dans Mon profil, où un nouveau numéro est confirmé par code), puis la
 * sécurité du compte (vers l'onglet Sécurité).
 */
export function CompteEtAcces() {
  const { t } = useTranslation('espace', { keyPrefix: 'parametres.compte' })
  const { account } = useSession()
  if (!account) return null
  const faits = [
    { cle: 'nom', valeur: account.name },
    { cle: 'telephone', valeur: account.telephone },
    { cle: 'email', valeur: account.identifiant.includes('@') ? account.identifiant : t('sansEmail') },
  ] as const
  return (
    <>
      <CartePro
        titre={t('titre')}
        description={t('description')}
        action={
          <Button asChild variant="secondary" size="sm">
            <Lien to={ROUTES.profil}>{t('modifier')}</Lien>
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-3.5 border-y border-border py-3">
          <Avatar className="size-[72px]">
            <AvatarImage src={account.avatar || undefined} alt={t('photoAlt', { nom: account.name })} className="object-cover" />
            <AvatarFallback>
              <ImageParDefaut genre="personne" civilite={account.civilite} />
            </AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-ui text-foreground">{account.name}</b>
            <span className="text-meta text-muted-foreground">{t('role')}</span>
          </span>
        </div>
        <dl className="grid gap-3.5 lg:grid-cols-3">
          {faits.map((f) => (
            <div key={f.cle} className="flex min-w-0 flex-col gap-1 rounded-md bg-muted p-3">
              <dt className="text-xs font-bold text-muted-foreground">{t(f.cle)}</dt>
              <dd className="text-sm font-semibold break-words text-foreground">{f.valeur}</dd>
            </div>
          ))}
        </dl>
      </CartePro>
      <CartePro titre={t('securite')}>
        <div>
          <LigneReglage titre={t('motDePasse')} aide={t('motDePasseAide')}>
            <Button asChild variant="secondary" size="sm" className="h-[34px] px-3.5">
              <Lien to={ROUTES.parametres('securite')}>{t('modifierCourt')}</Lien>
            </Button>
          </LigneReglage>
        </div>
      </CartePro>
    </>
  )
}

/** « Langue » : Français ou English, gardée dans ce navigateur. */
export function ChoixLangueCompte() {
  const { t, i18n } = useTranslation('espace')
  return (
    <CartePro titre={t('parametres.langue.titre')} description={t('parametres.langue.texte')}>
      <ToggleGroup
        type="single"
        variant="outline"
        size="lg"
        className="flex-wrap"
        aria-label={t('parametres.langue.titre')}
        value={langueActive(i18n.language)}
        onValueChange={(v) => {
          if (!v) return
          void i18n.changeLanguage(v)
        }}
      >
        {LANGUES.map((l) => (
          <ToggleGroupItem key={l.code} value={l.code}>
            {t(`parametres.langue.choix.${l.code}`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </CartePro>
  )
}
