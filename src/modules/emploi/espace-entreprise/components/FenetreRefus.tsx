import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { RadioGroup, RadioGroupItem } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Candidature } from '@/shared/types'

const MOTIFS = ['profil', 'pourvu', 'autre'] as const
type Motif = (typeof MOTIFS)[number]

/**
 * « Refuser la candidature » (canevas) : le motif (profil qui ne correspond
 * pas, poste déjà pourvu, autre motif à écrire) et un message facultatif. Le
 * candidat est prévenu avec le motif et le message.
 */
export function FenetreRefus({ candidature: c, offre, onFermer, onRefuser }: { candidature: Candidature | null; offre?: string; onFermer: () => void; onRefuser: (c: Candidature, motif: string, message: string) => Promise<void> }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures.refus' })
  const [motif, setMotif] = useState<Motif | ''>('')
  const [autre, setAutre] = useState('')
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const fermer = () => {
    setMotif('')
    setAutre('')
    setMessage('')
    setErreur('')
    onFermer()
  }
  const refuser = async () => {
    if (!c) return
    const texte = motif === 'autre' ? autre.trim() : motif ? t(`motifs.${motif}`) : ''
    if (!texte) return setErreur(motif === 'autre' ? t('erreurAutre') : t('erreurMotif'))
    setEnvoi(true)
    await onRefuser(c, texte, message.trim())
    setEnvoi(false)
    fermer()
  }
  return (
    <Fenetre
      ouverte={!!c}
      onFermer={fermer}
      titre={t('titre')}
      sousTitre={c ? `${c.nom} · ${offre ?? ''}` : undefined}
      pied={
        <>
          <Button variant="outline" onClick={fermer}>
            {t('annuler')}
          </Button>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void refuser()}>
            {t('confirmer')}
          </Button>
        </>
      }
    >
      <Champ id="refus-motif" label={t('motif')} requis erreur={erreur}>
        <RadioGroup
          id="refus-motif"
          value={motif}
          onValueChange={(v) => {
            setMotif(MOTIFS.find((m) => m === v) ?? '')
            setErreur('')
          }}
          className="flex flex-col gap-2.5"
        >
          {MOTIFS.map((m) => (
            <label key={m} className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-foreground">
              <RadioGroupItem value={m} />
              {t(`motifs.${m}`)}
            </label>
          ))}
        </RadioGroup>
      </Champ>
      {motif === 'autre' && <Input aria-label={t('autre')} placeholder={t('autre')} maxLength={160} value={autre} onChange={(e) => setAutre(e.target.value)} />}
      <Champ id="refus-message" label={t('message')} facultatif aide={t('aide')}>
        <Textarea id="refus-message" rows={3} maxLength={600} placeholder={t('messageExemple')} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Champ>
    </Fenetre>
  )
}
