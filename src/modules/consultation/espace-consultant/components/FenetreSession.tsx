import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { isBefore, parseISO } from 'date-fns'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, ChampTexte, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import type { ServiceConsultant, SessionFormation } from '@/shared/types'
import { jourISO } from '@/shared/utils/dates'
import { creerSession } from '@/shared/utils/formations'

/** Les durées proposées pour une session (minutes) : de 1 h à 2 jours. */
const DUREES = [60, 90, 120, 180, 240, 300, 360, 420, 480, 840] as const
type ModeSession = SessionFormation['mode']

/**
 * « Publier une session » d'une formation : la date et l'heure, la durée, en
 * ligne ou en présentiel (et le lieu), le nombre de places et le prix d'une
 * place. Publiée tout de suite ; les personnes qui gardent la formation en
 * favori sont prévenues.
 */
export function FenetreSession({ service, adresseParDefaut, onFermer }: { service: ServiceConsultant; adresseParDefaut?: string; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions.fenetre' })
  const { t: tc } = useTranslation()
  const { duree } = useTextesService()
  const [maintenant] = useState(() => new Date())
  // Les modes de la formation qui conviennent à une session ouverte à tous (« Sur site » se demande pour une équipe).
  const modes: ModeSession[] = (['enLigne', 'presentiel'] as const).filter((m) => service.modes.includes(m))
  const proposes: ModeSession[] = modes.length > 0 ? modes : ['enLigne', 'presentiel']
  const durees = [...new Set([...(service.duree ? [service.duree] : []), ...DUREES])].toSorted((a, b) => a - b)
  const schema = useMemo(
    () =>
      z
        .object({
          jour: z.string().min(1, t('erreurs.jour')),
          heure: z.string().min(1, t('erreurs.heure')),
          duree: z.string(),
          mode: z.enum(['enLigne', 'presentiel']),
          adresse: z.string().trim(),
          places: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 1000, t('erreurs.places')),
          prix: z.string().refine((v) => v.trim() !== '' && Number.isInteger(Number(v)) && Number(v) >= 0, t('erreurs.prix')),
        })
        .superRefine((v, ctx) => {
          if (v.jour && v.heure && isBefore(parseISO(`${v.jour}T${v.heure}`), maintenant)) ctx.addIssue({ code: 'custom', path: ['heure'], message: t('erreurs.passee') })
          if (v.mode === 'presentiel' && v.adresse.length < 3) ctx.addIssue({ code: 'custom', path: ['adresse'], message: t('erreurs.adresse') })
        }),
    [t, maintenant],
  )
  const { register, handleSubmit, watch, setValue, formState } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { jour: '', heure: '09:00', duree: String(service.duree ?? 240), mode: proposes[0] ?? 'enLigne', adresse: service.adresse ?? adresseParDefaut ?? '', places: String(service.participants ?? 20), prix: service.tarif === 0 ? '0' : '' },
  })
  const e = formState.errors
  const v = watch()
  const envoyer = handleSubmit(async (x) => {
    try {
      await creerSession(service, { quand: parseISO(`${x.jour}T${x.heure}`).toISOString(), duree: Number(x.duree), mode: x.mode, adresse: x.mode === 'presentiel' ? x.adresse.trim() : undefined, places: Number(x.places), prix: Number(x.prix) })
      toast.success(t('publiee'))
      onFermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  })
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={service.titre}
      pied={
        <>
          <Button variant="secondary" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button onClick={() => void envoyer()} loading={formState.isSubmitting}>
            {t('publier')}
          </Button>
        </>
      }
    >
      <form noValidate onSubmit={(ev) => void envoyer(ev)} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ id="ses-jour" label={t('jour')} requis erreur={e.jour?.message}>
            <ChampTexte id="ses-jour" type="date" min={jourISO(maintenant)} aria-invalid={!!e.jour || undefined} {...register('jour')} />
          </Champ>
          <Champ id="ses-heure" label={t('heure')} requis erreur={e.heure?.message}>
            <ChampTexte id="ses-heure" type="time" step={300} aria-invalid={!!e.heure || undefined} {...register('heure')} />
          </Champ>
        </div>
        <Champ id="ses-duree" label={t('duree')} requis>
          <ListeDeroulante id="ses-duree" valeur={v.duree} onChange={(x) => setValue('duree', x)} options={durees.map((m) => ({ value: String(m), label: duree(m) }))} grand />
        </Champ>
        <Champ id="ses-mode" label={t('mode')} requis>
          <RadioGroup id="ses-mode" value={v.mode} onValueChange={(m) => setValue('mode', m as ModeSession, { shouldValidate: formState.isSubmitted })} className="grid grid-cols-2 gap-2.5">
            {proposes.map((m) => (
              <RadioGroupOption key={m} value={m} className="h-11 text-sm">
                {tc(`consultation.modes.${m}`)}
              </RadioGroupOption>
            ))}
          </RadioGroup>
        </Champ>
        {v.mode === 'presentiel' && (
          <Champ id="ses-adresse" label={t('adresse')} requis erreur={e.adresse?.message}>
            <ChampTexte id="ses-adresse" maxLength={140} placeholder={t('adresseExemple')} aria-invalid={!!e.adresse || undefined} {...register('adresse')} />
          </Champ>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ id="ses-places" label={t('places')} requis erreur={e.places?.message}>
            <ChampTexte id="ses-places" type="number" inputMode="numeric" min={1} aria-invalid={!!e.places || undefined} {...register('places')} />
          </Champ>
          <Champ id="ses-prix" label={t('prix')} aide={t('prixAide')} requis erreur={e.prix?.message}>
            <ChampTexte id="ses-prix" type="number" inputMode="numeric" min={0} step={500} placeholder={t('prixExemple')} aria-invalid={!!e.prix || undefined} {...register('prix')} />
          </Champ>
        </div>
      </form>
    </Fenetre>
  )
}
