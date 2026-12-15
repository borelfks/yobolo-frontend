import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { BadgeCheck, Bell, BriefcaseBusiness, CalendarCheck, Hourglass, FileCheck2, GraduationCap, Handshake, MessageCircle, type LucideIcon } from 'lucide-react'
import { data } from '@/data'
import { useNotificationsCompte } from '@/data/hooks'
import { CarteCompte, EnTeteCompte, PucesCompte } from '@/shared/blocs/CadreCompte'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import type { NotificationCompte, SujetNotification } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { dateRelative } from '@/shared/utils/dates'

/*
 * Les notifications d'un compte (une personne, une école, une entreprise, un
 * consultant) : un seul code pour la page « Notifications » et les Paramètres
 * des espaces. Un clic marque lue et ouvre la page annoncée.
 */

/** L'icône de chaque sujet sur son rond de couleur (canevas : réponse en violet, école en bleu, nouveauté en ambre). */
const APPARENCE: Record<SujetNotification, { icone: LucideIcon; rond: string }> = {
  message: { icone: MessageCircle, rond: 'bg-tone-violet-soft text-tone-violet' },
  review: { icone: GraduationCap, rond: 'bg-primary-tint text-primary' },
  info: { icone: Bell, rond: 'bg-warning-soft text-warning-strong' },
  preRegistration: { icone: FileCheck2, rond: 'bg-success-soft text-success' },
  session: { icone: CalendarCheck, rond: 'bg-primary-tint text-primary' },
  candidature: { icone: BriefcaseBusiness, rond: 'bg-success-soft text-success' },
  profilPro: { icone: BadgeCheck, rond: 'bg-primary-tint text-primary' },
  offre: { icone: Hourglass, rond: 'bg-warning-soft text-warning-strong' },
  consultation: { icone: Handshake, rond: 'bg-tone-violet-soft text-tone-violet' },
}

/**
 * Une notification (canevas « Notifications ») : rond de son sujet, titre,
 * texte, date ; non lue, sur fond bleu pâle avec la date en bleu et un point.
 * Un clic la marque lue et ouvre la page qu'elle annonce, s'il y en a une.
 */
export function LigneNotification({ notification: n }: { notification: NotificationCompte }) {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const { icone: Icone, rond } = APPARENCE[n.type]
  const ouvrir = async () => {
    if (!n.lu) await data.update('notificationsCompte', n.id, { lu: true })
    if (n.vers) void navigate({ href: n.vers })
  }
  return (
    <article className={cn('-mx-3 flex items-start gap-3 border-t border-border px-3 py-3.5', !n.lu && 'bg-primary-wash')}>
      <span className={cn('grid size-12 shrink-0 place-items-center rounded-full', rond)}>
        <Icone className="size-[22px]" aria-hidden />
      </span>
      <Button
        variant="ghost"
        onClick={() => void ouvrir()}
        className="h-auto min-w-0 flex-1 flex-col items-start gap-[3px] rounded-none p-0 text-left font-normal whitespace-normal text-foreground hover:bg-transparent hover:text-foreground"
      >
        <b className="text-ui">{n.titre}</b>
        <span className="text-sm text-foreground-soft">{n.texte}</span>
        <span className={cn('text-xs font-bold', n.lu ? 'text-subtle-foreground' : 'text-primary')}>{dateRelative(n.le, { style: 'long' })}</span>
      </Button>
      {!n.lu && <span aria-label={t('notifications.nonLue')} role="img" className="size-2.5 shrink-0 self-center rounded-full bg-primary" />}
    </article>
  )
}

/**
 * Les notifications d'un compte (canevas « Notifications ») : « Tout marquer comme lu »,
 * Toutes / Non lues (dans l'adresse `adresse`), Nouvelles puis Plus tôt ; `reglages` :
 * le lien vers ses réglages (une personne : Paramètres ; une entreprise les a sur la même page).
 */
export function ListeNotifications({ compteId, adresse, reglages }: { compteId: string; adresse: string; reglages?: string }) {
  const { t } = useTranslation('common')
  const [parametres] = useParametresRecherche()
  const seulementNonLues = parametres.get('filtre') === 'non-lues'
  const toutes = useNotificationsCompte(compteId)
  const nonLues = toutes.filter((n) => !n.lu)
  const groupes = [
    { cle: 'nouvelles' as const, items: nonLues },
    { cle: 'plusTot' as const, items: seulementNonLues ? [] : toutes.filter((n) => n.lu) },
  ].filter((g) => g.items.length > 0)

  const toutLire = async () => {
    try {
      await Promise.all(nonLues.map((n) => data.update('notificationsCompte', n.id, { lu: true })))
      toast.success(t('notifications.toutesLues'))
    } catch {
      toast.error(t('notifications.echec'))
    }
  }

  return (
    <CarteCompte>
      <EnTeteCompte
        titre={t('notifications.titre')}
        action={
          nonLues.length > 0 && (
            <Button variant="link" onClick={() => void toutLire()}>
              {t('notifications.toutLire')}
            </Button>
          )
        }
      />
      <PucesCompte
        titre={t('notifications.filtres.titre')}
        puces={[
          { cle: 'toutes', vers: adresse, libelle: t('notifications.filtres.toutes'), actif: !seulementNonLues },
          { cle: 'non-lues', vers: `${adresse}?filtre=non-lues`, libelle: t('notifications.filtres.nonLues', { count: nonLues.length }), actif: seulementNonLues },
        ]}
      />
      {groupes.map((g) => (
        <section key={g.cle} aria-labelledby={`groupe-${g.cle}`} className="flex flex-col">
          <h2 id={`groupe-${g.cle}`} className="pt-2.5 pb-1.5 text-ui font-bold">
            {t(`notifications.groupes.${g.cle}`)}
          </h2>
          {g.items.map((n) => (
            <LigneNotification key={n.id} notification={n} />
          ))}
        </section>
      ))}
      {groupes.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{seulementNonLues ? t('notifications.aucuneNonLue') : t('notifications.aucune')}</p>}
      {reglages && (
        <Button asChild variant="link" className="justify-start border-t border-border pt-2">
          <Lien to={reglages}>{t('notifications.parametresLien')}</Lien>
        </Button>
      )}
    </CarteCompte>
  )
}
