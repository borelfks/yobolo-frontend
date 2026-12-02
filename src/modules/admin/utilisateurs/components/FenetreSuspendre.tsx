import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { Label } from '@/shared/shadcn/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'
import { Textarea } from '@/shared/shadcn/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { useActionsCompte, type CibleCompte } from '@/modules/admin/utilisateurs/hooks/useActionsCompte'
import { DUREES, MOTIFS, estDuree, estMotif, type Duree, type Motif } from '@/modules/admin/utilisateurs/utilisateursRegles'

/**
 * La fenêtre « Suspendre le compte » du canevas : motif, durée (7 jours,
 * 30 jours, définitive) et message envoyé au compte, prérempli selon la durée.
 */
export function FenetreSuspendre({ cible, ouverte, surChangement }: { cible: CibleCompte; ouverte: boolean; surChangement: (ouverte: boolean) => void }) {
  return (
    <Dialog open={ouverte} onOpenChange={surChangement}>
      <DialogContent className="max-w-[calc(100%-2rem)] gap-3.5 p-5 sm:max-w-[560px]">
        {/* Monté à chaque ouverture : les choix repartent de zéro. */}
        {ouverte && <Formulaire cible={cible} fermer={() => surChangement(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function Formulaire({ cible, fermer }: { cible: CibleCompte; fermer: () => void }) {
  const { t } = useTranslation('admin-utilisateurs')
  const { suspendre } = useActionsCompte()
  const id = useId()
  const [motif, setMotif] = useState<Motif>('trompeuses')
  const [duree, setDuree] = useState<Duree>('7')
  const [message, setMessage] = useState<string>()
  const [envoi, setEnvoi] = useState(false)
  const nom = cible.nomCourt ?? cible.nom
  const messageParDefaut = t('suspension.message', {
    destinataire: cible.nom,
    compte: cible.type === 'personne' ? t('suspension.votreCompte') : t('suspension.leCompte', { nom: cible.nom }),
    duree: t(`suspension.pour.${duree}`),
  })

  const confirmer = async () => {
    setEnvoi(true)
    if (await suspendre(cible, { motif, duree })) fermer()
    else setEnvoi(false)
  }

  return (
    <>
      <DialogHeader className="pr-10 text-left">
        <DialogTitle className="text-xl leading-snug font-extrabold">{t(`suspension.titre.${cible.type}`, { nom })}</DialogTitle>
        <DialogDescription className="text-sm text-foreground-soft">{t(`suspension.texte.${cible.type}`, { nom: cible.nom })}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-motif`}>
          {t('suspension.motif')} <span className="text-destructive">*</span>
        </Label>
        <Select value={motif} onValueChange={(v) => estMotif(v) && setMotif(v)}>
          <SelectTrigger id={`${id}-motif`} aria-required>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MOTIFS.map((m) => (
              <SelectItem key={m} value={m}>
                {t(`motifs.${m}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">{t('suspension.duree')}</legend>
        <ToggleGroup type="single" variant="outline" size="lg" value={duree} onValueChange={(v) => estDuree(v) && setDuree(v)} className="flex-wrap">
          {DUREES.map((d) => (
            <ToggleGroupItem key={d} value={d}>
              {t(`duree.${d}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </fieldset>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-message`}>{t('suspension.messageEnvoye')}</Label>
        <Textarea id={`${id}-message`} rows={4} value={message ?? messageParDefaut} onChange={(e) => setMessage(e.target.value)} />
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{t('annuler')}</Button>
        </DialogClose>
        <Button variant="destructive-solid" loading={envoi} onClick={() => void confirmer()}>
          {t('actions.suspendre')}
        </Button>
      </DialogFooter>
    </>
  )
}
