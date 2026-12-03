import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data, dateDeCreation } from '@/data'
import { useNotificationsCompte } from '@/data/hooks'
import { LigneNotification } from '@/modules/compte/mon-espace/components/LigneNotification'
import { CarteCompte, EnTeteCompte, PucesCompte } from '@/shared/blocs/CadreCompte'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import type { NotificationCompte } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'

/** L'ordre des notifications : la plus récente d'abord (date de création de son identifiant). */
const rang = (n: NotificationCompte) => dateDeCreation(n.id)?.getTime() ?? 0

/**
 * Les notifications d'un compte (canevas « Notifications ») : « Tout marquer comme lu »,
 * Toutes / Non lues (dans l'adresse `adresse`), Nouvelles puis Plus tôt ; `reglages` :
 * le lien vers ses réglages (une personne : Paramètres ; une entreprise les a sur la même page).
 */
export function ListeNotifications({ compteId, adresse, reglages }: { compteId: string; adresse: string; reglages?: string }) {
  const { t } = useTranslation('espace')
  const [parametres] = useParametresRecherche()
  const seulementNonLues = parametres.get('filtre') === 'non-lues'
  const toutes = useNotificationsCompte(compteId).toSorted((a, b) => rang(b) - rang(a))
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
      toast.error(t('parametres.notifications.echec'))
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
