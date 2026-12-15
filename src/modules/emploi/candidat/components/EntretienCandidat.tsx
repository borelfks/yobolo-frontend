import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { MapPin, MonitorPlay, Video } from 'lucide-react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Entretien } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { confirmerEntretien, declinerEntretien, peutRejoindre } from '@/shared/utils/entretiens'
import { ROUTES } from '@/shared/utils/routes'

/** « Confirmer l’entretien » ou « Je ne peux pas » (un mot facultatif) : l'entreprise est prévenue. */
export function ConfirmerEntretien({ e, entreprise }: { e: Entretien; entreprise: string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'entretien' })
  const { t: tc } = useTranslation()
  const [decliner, setDecliner] = useState(false)
  const [motif, setMotif] = useState('')
  const [envoi, setEnvoi] = useState(false)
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
  if (e.statut !== 'propose') return null
  return (
    <>
      <Button size="sm" loading={envoi} onClick={() => void essayer(() => confirmerEntretien(e), t('confirme', { entreprise }))}>
        {t('confirmer')}
      </Button>
      <Button size="sm" variant="outline" onClick={() => setDecliner(true)}>
        {t('decliner')}
      </Button>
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
    </>
  )
}

/**
 * L'entretien d'une candidature, résumé dans « Mes candidatures » : le jour,
 * l'heure, le format, son état ; « Confirmer l’entretien » ou « Je ne peux
 * pas » ; « Rejoindre l’entretien » le jour venu ; « Voir l’entretien » (sa
 * page : les détails, les échanges avec l'entreprise).
 */
export function EntretienCandidat({ e, entreprise }: { e: Entretien; entreprise: string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'entretien' })
  const { t: tc } = useTranslation()
  const [maintenant] = useState(() => new Date())
  return (
    <span className="mt-2 flex flex-col gap-2 rounded-md border border-border bg-background p-3">
      {/* L'état est déjà celui de la candidature (« Entretien proposé », « Entretien programmé »…). */}
      <b className="text-sm text-foreground">{t('titre')}</b>
      <span className="inline-flex items-start gap-1.5 text-sm text-foreground">
        {e.format === 'enLigne' ? <MonitorPlay className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> : <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />}
        <span className="[overflow-wrap:anywhere]">
          {t('quand', { quand: formaterDate(e.quand, 'dateHeure'), format: tc(`emploi.entretiens.formats.${e.format}`) })}
          {e.format === 'presentiel' && e.adresse && ` · ${e.adresse}`}
        </span>
      </span>
      <span className="flex flex-wrap gap-2">
        <ConfirmerEntretien e={e} entreprise={entreprise} />
        {peutRejoindre(e, maintenant) && (
          <Button asChild size="sm">
            <Lien to={ROUTES.entretienCandidature(e.id, true)}>
              <Video aria-hidden />
              {tc('emploi.entretiens.bureau')}
            </Lien>
          </Button>
        )}
        <Button asChild size="sm" variant="secondary">
          <Lien to={ROUTES.entretienCandidature(e.id)}>{t('voir')}</Lien>
        </Button>
      </span>
    </span>
  )
}
