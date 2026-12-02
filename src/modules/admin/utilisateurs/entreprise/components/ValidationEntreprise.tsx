import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Champ } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Entreprise } from '@/shared/types'
import { useValidationEntreprise } from '@/modules/admin/utilisateurs/hooks/useValidationEntreprise'

const largeur = 'flex-[1_1_100%] md:flex-none'

/**
 * Les boutons de validation de l'en-tête d'une fiche d'entreprise : « Valider
 * l'entreprise » (en attente ou refusée) et « Refuser » (en attente ou
 * validée), qui demande le motif dans une fenêtre.
 */
export function BoutonsValidation({ entreprise }: { entreprise: Entreprise }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprises' })
  const { valider, refuser } = useValidationEntreprise()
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
    if (await faire(() => refuser(entreprise, motif))) {
      setOuverte(false)
      setMotif('')
    }
  }
  return (
    <>
      {entreprise.statut !== 'Refusée' && (
        <Button variant="destructive" className={largeur} onClick={() => setOuverte(true)}>
          {t('refuser')}
        </Button>
      )}
      {entreprise.statut !== 'Validée' && (
        <Button className={largeur} loading={envoi} onClick={() => void faire(() => valider(entreprise))}>
          {t('valider')}
        </Button>
      )}
      <Dialog open={ouverte} onOpenChange={setOuverte}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{t('refusTitre', { nom: entreprise.nom })}</DialogTitle>
            <DialogDescription>{t('refusTexte')}</DialogDescription>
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
