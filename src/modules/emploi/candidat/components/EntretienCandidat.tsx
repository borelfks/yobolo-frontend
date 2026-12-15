import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { MapPin, MonitorPlay, Video } from 'lucide-react'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { BadgeEntretien } from '@/shared/blocs/BadgesEmploi'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Conversation } from '@/shared/blocs/Salle'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Entretien } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { bureauOuvert, confirmerEntretien, declinerEntretien } from '@/shared/utils/entretiens'
import { ROUTES } from '@/shared/utils/routes'

/**
 * L'entretien d'une candidature, vu par le candidat (Mes candidatures) : le
 * jour, l'heure, le format (et l'adresse), la note de l'entreprise ;
 * « Confirmer l'entretien » ou « Je ne peux pas » ; le jour venu, « Ouvrir le
 * Bureau privé » ; « Échanger avec l'entreprise » à tout moment.
 */
export function EntretienCandidat({ e, entreprise }: { e: Entretien; entreprise: string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'entretien' })
  const { t: tc } = useTranslation()
  const { account } = useSession()
  const [maintenant] = useState(() => new Date())
  const [decliner, setDecliner] = useState(false)
  const [motif, setMotif] = useState('')
  const [echanges, setEchanges] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  if (!account) return null
  const essayer = async (faire: () => Promise<unknown>, message: string) => {
    setEnvoi(true)
    try {
      await faire()
      toast.success(message)
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <span className="mt-2 flex flex-col gap-2 rounded-md border border-border bg-background p-3">
      <span className="flex flex-wrap items-center gap-2">
        <b className="text-sm text-foreground">{t('titre')}</b>
        <BadgeEntretien e={e} />
      </span>
      <span className="inline-flex items-start gap-1.5 text-sm text-foreground">
        {e.format === 'enLigne' ? <MonitorPlay className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> : <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />}
        <span className="[overflow-wrap:anywhere]">
          {t('quand', { quand: formaterDate(e.quand, 'dateHeure'), format: tc(`emploi.entretiens.formats.${e.format}`) })}
          {e.format === 'presentiel' && e.adresse && ` · ${e.adresse}`}
        </span>
      </span>
      {e.note && <span className="text-meta [overflow-wrap:anywhere] whitespace-pre-line text-muted-foreground">{t('note', { note: e.note })}</span>}
      <span className="flex flex-wrap gap-2">
        {e.statut === 'propose' && (
          <>
            <Button size="sm" loading={envoi} onClick={() => void essayer(() => confirmerEntretien(e), t('confirme', { entreprise }))}>
              {t('confirmer')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setDecliner(true)}>
              {t('decliner')}
            </Button>
          </>
        )}
        {e.statut === 'confirme' && e.format === 'enLigne' &&
          (bureauOuvert(e, maintenant) ? (
            <Button asChild size="sm">
              <Lien to={ROUTES.bureauPrive(e.id)}>
                <Video aria-hidden />
                {tc('emploi.entretiens.bureau')}
              </Lien>
            </Button>
          ) : (
            <span className="text-meta text-muted-foreground">{tc('emploi.entretiens.bureauAide')}</span>
          ))}
        <Button size="sm" variant="secondary" onClick={() => setEchanges(true)}>
          {t('echanger')}
        </Button>
      </span>
      <AlertDialog open={decliner} onOpenChange={setDecliner}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('declinerTitre')}</AlertDialogTitle>
            <AlertDialogDescription>{t('declinerTexte', { entreprise })}</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea aria-label={t('declinerMessage')} placeholder={t('declinerMessage')} rows={3} maxLength={300} value={motif} onChange={(x) => setMotif(x.target.value)} />
          <AlertDialogFooter>
            <AlertDialogCancel>{t('annuler')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void essayer(() => declinerEntretien(e, motif), t('declineToast'))}>{t('decliner')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Fenetre
        ouverte={echanges}
        onFermer={() => setEchanges(false)}
        titre={t('echangesTitre', { entreprise })}
        pied={
          <Button variant="outline" onClick={() => setEchanges(false)}>
            {t('fermer')}
          </Button>
        }
      >
        <Conversation fil={{ entretienId: e.id }} ouvert={e.statut !== 'annule'} moi={account} nomMoi={e.candidatNom} />
      </Fenetre>
    </span>
  )
}
