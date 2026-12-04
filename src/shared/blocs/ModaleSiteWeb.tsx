import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Globe } from 'lucide-react'
import { data, useCollection } from '@/data'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { SUJET_SITE_WEB } from '@/shared/hooks/useProposerSiteWeb'

/**
 * « Vous n’avez pas encore de site web ? » (canevas : école et entreprise) :
 * ouverte après un enregistrement du profil sans site web. « Être contacté »
 * enregistre une demande à l'assistance (table `demandesAssistance`), au nom
 * de l'école ou de l'entreprise et avec le contact du compte : l'équipe la
 * traite dans Assistance (« À traiter » et l'onglet « Sites web »).
 */
export function ModaleSiteWeb({ compteId, open, onClose }: { compteId?: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation('common', { keyPrefix: 'siteWeb' })
  const compte = useCollection('comptes').find((c) => c.id === compteId)
  const etablissement = useCollection('etablissements').find((e) => !!compte?.ecoleId && e.id === compte.ecoleId)
  const entreprise = useCollection('entreprises').find((e) => !!compte?.entrepriseId && e.id === compte.entrepriseId)
  const demander = async () => {
    if (compteId) {
      const nom = etablissement?.nom ?? entreprise?.nom ?? compte?.name
      const contact = compte ? compte.identifiant || compte.telephone : undefined
      // Sujet et message gardés en français (les données ne se traduisent pas), pour retrouver la demande dans les deux langues.
      await data.create('demandesAssistance', { compteId, sujet: SUJET_SITE_WEB, message: t('message', { lng: 'fr' }), envoyeeLe: new Date().toISOString(), statut: 'Envoyée', nom, contact }, 'demande')
    }
    toast.success(t('envoyee'))
    onClose()
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="gap-3.5 rounded-2xl p-5 sm:max-w-[440px]">
        <DialogHeader className="flex-row items-start gap-2.5 pr-8 text-left">
          <Globe className="mt-0.5 size-[22px] shrink-0 text-primary" aria-hidden />
          <DialogTitle className="text-lg leading-snug font-bold">{t('titre')}</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-ui text-foreground">{t('texte')}</DialogDescription>
        <DialogFooter className="flex-row flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t('plusTard')}
          </Button>
          <Button onClick={() => void demander()}>{t('action')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
