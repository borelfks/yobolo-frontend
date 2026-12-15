import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/shadcn/button'
import { Checkbox } from '@/shared/shadcn/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/shared/shadcn/dialog'
import { Label } from '@/shared/shadcn/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'
import { Textarea } from '@/shared/shadcn/textarea'
import { cleMotif, MOTIFS_MASQUAGE, type MotifMasquage } from '@/modules/admin/moderation/moderationRegles'

/**
 * 8.5 Fenêtre « Masquer le contenu » : le contenu visé, le motif (obligatoire),
 * le message envoyé à l'auteur (prérempli selon le motif) et « Marquer aussi
 * ses signalements comme traités » (coché).
 */
export function FenetreMasquer({
  ouverte,
  onOpenChange,
  qui,
  texte,
  onMasquer,
}: {
  ouverte: boolean
  onOpenChange: (ouverte: boolean) => void
  qui: string
  texte: string
  /** `message` : celui que l'administrateur a réécrit pour l'auteur (sinon le message prévu, avec le motif). */
  onMasquer: (motif: MotifMasquage, traiterSignalements: boolean, message?: string) => Promise<boolean>
}) {
  const { t } = useTranslation('admin-moderation')
  const id = useId()
  const [motif, setMotif] = useState<MotifMasquage>(MOTIFS_MASQUAGE[0])
  const [message, setMessage] = useState<string | null>(null)
  const [traiter, setTraiter] = useState(true)
  const [envoi, setEnvoi] = useState(false)
  const libelleMotif = (m: MotifMasquage) => t(`motifs.${cleMotif(m) ?? 'spam'}`)
  // Le message suit le motif tant que l'administrateur ne l'a pas réécrit.
  const messageAffiche = message ?? t('masquer.messageAuteur', { motif: libelleMotif(motif).toLowerCase() })

  const masquer = async () => {
    setEnvoi(true)
    const ok = await onMasquer(motif, traiter, message?.trim() || undefined)
    setEnvoi(false)
    if (ok) onOpenChange(false)
  }

  return (
    <Dialog open={ouverte} onOpenChange={onOpenChange}>
      <DialogContent className="gap-3.5 p-5 sm:max-w-[560px]">
        <DialogTitle className="pr-10 text-xl font-extrabold">{t('masquer.titre')}</DialogTitle>
        <DialogDescription asChild>
          <div className="flex flex-col gap-1 rounded-md bg-background px-3.5 py-3 text-sm text-foreground">
            <b>{qui}</b>
            <span className="[overflow-wrap:anywhere]">{t('masquer.citation', { texte })}</span>
          </div>
        </DialogDescription>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-motif`}>
            {t('masquer.motif')}
            <span aria-hidden className="-ml-1 text-destructive">
              *
            </span>
          </Label>
          <Select value={motif} onValueChange={(v) => setMotif(v as MotifMasquage)}>
            <SelectTrigger id={`${id}-motif`} aria-required>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MOTIFS_MASQUAGE.map((m) => (
                <SelectItem key={m} value={m}>
                  {libelleMotif(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-message`}>{t('masquer.message')}</Label>
          <Textarea id={`${id}-message`} rows={3} className="min-h-[88px]" value={messageAffiche} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <div className="flex items-center gap-2.5">
          <Checkbox id={`${id}-traiter`} checked={traiter} onCheckedChange={(v) => setTraiter(v === true)} />
          <Label htmlFor={`${id}-traiter`} className="font-semibold">
            {t('masquer.traiterSignalements')}
          </Label>
        </div>
        <DialogFooter className="flex-row flex-wrap justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('actions.annuler')}
          </Button>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void masquer()}>
            {t('actions.masquer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
