import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Champ } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { Textarea } from '@/shared/shadcn/textarea'

const largeur = 'flex-[1_1_100%] md:flex-none'

/**
 * Valider ou refuser ce qu'un compte a envoyé (une entreprise, un profil
 * professionnel) : « Valider » (en attente ou refusé), « Refuser » (en attente
 * ou validé), qui demande le motif dans une fenêtre. `textes` : les libellés
 * propres à ce qu'on décide.
 */
export function BoutonsDecision({
  etat,
  textes,
  onValider,
  onRefuser,
}: {
  etat: 'attente' | 'valide' | 'refuse'
  textes: { valider: string; refuser: string; refusTitre: string; refusTexte: string }
  onValider: () => Promise<boolean>
  onRefuser: (motif: string) => Promise<boolean>
}) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprises' })
  const [ouverte, setOuverte] = useState(false)
  const [motif, setMotif] = useState('')
  const [erreur, setErreur] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const faire = async (action: () => Promise<boolean>) => {
    setEnvoi(true)
    const ok = await action()
    setEnvoi(false)
    return ok
  }
  const confirmerRefus = async () => {
    if (motif.trim().length < 5) return setErreur(true)
    if (await faire(() => onRefuser(motif))) {
      setOuverte(false)
      setMotif('')
    }
  }
  return (
    <>
      {etat !== 'refuse' && (
        <Button variant="destructive" className={largeur} onClick={() => setOuverte(true)}>
          {textes.refuser}
        </Button>
      )}
      {etat !== 'valide' && (
        <Button className={largeur} loading={envoi} onClick={() => void faire(onValider)}>
          {textes.valider}
        </Button>
      )}
      <Dialog open={ouverte} onOpenChange={setOuverte}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{textes.refusTitre}</DialogTitle>
            <DialogDescription>{textes.refusTexte}</DialogDescription>
          </DialogHeader>
          <Champ id="motif-refus" label={t('motif')} requis erreur={erreur ? t('motifRequis') : undefined}>
            <Textarea
              id="motif-refus"
              className="h-[100px]"
              value={motif}
              placeholder={t('motifExemple')}
              aria-invalid={erreur || undefined}
              onChange={(ev) => {
                setMotif(ev.target.value)
                setErreur(false)
              }}
            />
          </Champ>
          <DialogFooter className="flex-row flex-wrap justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline">{t('fermer')}</Button>
            </DialogClose>
            <Button variant="destructive" loading={envoi} onClick={() => void confirmerRefus()}>
              {t('confirmerRefus')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
