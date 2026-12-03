import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ThumbsUp } from 'lucide-react'
import { data } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ActionAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { Label } from '@/shared/shadcn/label'
import { RadioGroup, RadioGroupItem } from '@/shared/shadcn/radio-group'
import { partager } from '@/shared/utils/liens'
import { load, save } from '@/shared/utils/storage'

const MOTIFS = ['inappropriate', 'false', 'spam', 'other'] as const
type Motif = (typeof MOTIFS)[number]

/**
 * Sous un avis (établissement, auto-école ou talent) : Utile (compté dans la base ;
 * ce navigateur retient son vote), Partager (lien copié), Signaler (ouvre la
 * fenêtre de signalement).
 */
export function ActionsAvis({ avisId, table, utile, titrePartage, signale, onSignaler }: { avisId: string; table: 'avisEtablissements' | 'avisAutoEcoles' | 'avisTalents'; utile: number; titrePartage: string; signale: boolean; onSignaler: () => void }) {
  const { t } = useTranslation('reviews', { keyPrefix: 'actions' })
  const [vote, setVote] = useState(() => load<string[]>('avis-utiles', []).includes(avisId))
  const [copie, setCopie] = useState(false)
  const voter = async () => {
    const votes = load<string[]>('avis-utiles', [])
    const suivant = !vote
    setVote(suivant)
    save('avis-utiles', suivant ? [...votes, avisId] : votes.filter((x) => x !== avisId))
    await data.update(table, avisId, { utile: Math.max(0, utile + (suivant ? 1 : -1)) })
  }
  const partagerAvis = async () => {
    try {
      if ((await partager(titrePartage, window.location.href)) === 'copie') {
        setCopie(true)
        toast.success(t('lienCopie'))
      }
    } catch {
      toast.error(t('partageImpossible'))
    }
  }
  return (
    <>
      <ActionAvis actif={vote} aria-pressed={vote} onClick={() => void voter()}>
        <ThumbsUp className="size-4" fill={vote ? 'currentColor' : 'none'} aria-hidden />
        {t('utile')}
        {utile > 0 && ` (${utile})`}
      </ActionAvis>
      <ActionAvis actif={copie} onClick={() => void partagerAvis()}>
        {copie ? t('lienCopie') : t('partager')}
      </ActionAvis>
      <ActionAvis actif={signale} ton="destructive" onClick={signale ? () => undefined : onSignaler}>
        {signale ? t('signale') : t('signaler')}
      </ActionAvis>
    </>
  )
}

/** « Signaler cet avis » : le motif, puis le signalement est enregistré pour YIBOLO (`signalementsAvis`). */
export function FenetreSignalement({ avisId, cible, onClose, onSignale }: { avisId: string | null; cible: 'etablissement' | 'auto-ecole' | 'talent'; onClose: () => void; onSignale: (id: string) => void }) {
  const { t } = useTranslation('reviews', { keyPrefix: 'actions' })
  const { account } = useSession()
  const [motif, setMotif] = useState<Motif>('inappropriate')
  const [envoi, setEnvoi] = useState(false)
  const envoyer = async () => {
    if (!avisId) return
    setEnvoi(true)
    try {
      await data.create('signalementsAvis', { avisId, cible, compteId: account?.id, motif, le: new Date().toISOString() }, 'signalement')
      onSignale(avisId)
      onClose()
      toast.success(t('signalementEnvoye'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Dialog open={avisId !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{t('signalerTitre')}</DialogTitle>
          <DialogDescription>{t('signalerIntro')}</DialogDescription>
        </DialogHeader>
        <RadioGroup value={motif} onValueChange={(v) => setMotif(v as Motif)} className="gap-3">
          {MOTIFS.map((m) => (
            <div key={m} className="flex items-center gap-2.5">
              <RadioGroupItem id={`motif-${m}`} value={m} />
              <Label htmlFor={`motif-${m}`} className="font-normal">
                {t(`motifs.${m}`)}
              </Label>
            </div>
          ))}
        </RadioGroup>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('annuler')}
          </Button>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void envoyer()}>
            {t('envoyer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
