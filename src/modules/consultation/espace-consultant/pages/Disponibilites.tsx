import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { parseISO, startOfDay } from 'date-fns'
import { X } from 'lucide-react'
import { data, useCollection } from '@/data'
import { EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { CartePro, LigneReglage, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Champ, ChampTexte, ListeDeroulante, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Switch } from '@/shared/shadcn/switch'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { DisponibiliteConsultant } from '@/shared/types'
import { CRENEAUX, DELAIS_RESERVATION, dureeEnClair, HEURES_DISPONIBILITE } from '@/shared/utils/consultation'
import { formaterDate, jourISO } from '@/shared/utils/dates'
import { aChange } from '@/shared/utils/modifications'
import { ROUTES } from '@/shared/utils/routes'

const JOURS = ['1', '2', '3', '4', '5', '6', '7'] as const

/**
 * « Mes disponibilités » (canevas, page 5) : les jours ouverts, les heures, la
 * pause de midi, la durée d'un créneau, le délai de réservation, l'annulation
 * gratuite et les jours fermés. Une ligne par consultant (`disponibilitesConsultant`).
 */
export function Disponibilites() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={1} />}>
      <Page />
    </ChargementDonnees>
  )
}

function Page() {
  const moi = useMoiConsultant()
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === moi?.id)
  if (!moi) return <MessagePage type="404" />
  return <Formulaire key={dispo ? 'enregistree' : 'nouvelle'} expertId={moi.id} dispo={dispo} />
}

function Formulaire({ expertId, dispo }: { expertId: string; dispo?: DisponibiliteConsultant }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'disponibilites' })
  const { t: tc } = useTranslation()
  const [nouveauFerme, setNouveauFerme] = useState('')
  const schema = useMemo(
    () =>
      z
        .object({
          jours: z.array(z.string()).min(1, t('erreurs.jours')),
          debut: z.string(),
          fin: z.string(),
          pause: z.boolean(),
          creneau: z.string(),
          delai: z.string(),
          annulation: z.string(),
          fermes: z.array(z.string()),
        })
        .refine((v) => v.fin > v.debut, { path: ['fin'], message: t('erreurs.heures') }),
    [t],
  )
  const depart = () => ({
    jours: (dispo?.jours ?? [1, 2, 3, 4, 5]).map(String),
    debut: dispo?.debut ?? '08:00',
    fin: dispo?.fin ?? '17:00',
    pause: dispo?.pause ?? true,
    creneau: String(dispo?.creneau ?? 60),
    delai: String(dispo?.delai ?? 24),
    annulation: String(dispo?.annulation ?? 24),
    fermes: dispo?.fermes ?? [],
  })
  const { handleSubmit, watch, setValue, reset, formState } = useForm({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: depart() })
  const e = formState.errors
  const v = watch()
  const valider = formState.isSubmitted
  // Une première fois (rien d'enregistré) : on peut enregistrer tout de suite les valeurs proposées.
  const modifie = !dispo || aChange(v, depart())
  const choisir = (champ: 'debut' | 'fin' | 'creneau' | 'delai' | 'annulation') => (x: string) => setValue(champ, x, { shouldValidate: valider, shouldDirty: true })
  const [aujourdhui] = useState(() => jourISO(new Date()))

  const ajouterFerme = () => {
    if (!nouveauFerme || nouveauFerme < aujourdhui) return void toast.error(t('erreurs.ferme'))
    if (!v.fermes.includes(nouveauFerme)) setValue('fermes', [...v.fermes, nouveauFerme].sort(), { shouldDirty: true })
    setNouveauFerme('')
  }
  const enregistrer = handleSubmit(async (x) => {
    try {
      await data.put('disponibilitesConsultant', { id: expertId, jours: x.jours.map(Number).sort(), debut: x.debut, fin: x.fin, pause: x.pause, creneau: Number(x.creneau), delai: Number(x.delai), annulation: Number(x.annulation), fermes: x.fermes.filter((f) => f >= aujourdhui) })
      reset(x)
      toast.success(t('enregistre'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  })
  const heures = HEURES_DISPONIBILITE.map((h) => ({ value: h, label: h }))
  const libelleCreneau = (m: number) => {
    const d = dureeEnClair(m)
    return d.cle === 'jours' ? tc('consultation.duree.jours', { count: d.n }) : tc(`consultation.duree.${d.cle}`, { n: d.n })
  }

  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} miettes={[{ label: t('agenda'), to: ROUTES.espaceConsultant.agenda() }, { label: t('titre') }]} />
      <form noValidate onSubmit={(ev) => void enregistrer(ev)}>
        <CartePro titre={t('carte')} description={t('carteTexte')}>
          <Champ id="d-jours" label={t('jours')} requis erreur={e.jours?.message}>
            <ToggleGroup id="d-jours" type="multiple" variant="outline" value={v.jours} onValueChange={(x) => setValue('jours', x, { shouldValidate: valider, shouldDirty: true })} className="flex-wrap justify-start gap-2" aria-label={t('jours')}>
              {JOURS.map((j) => (
                <ToggleGroupItem key={j} value={j} aria-label={tc(`consultation.joursLongs.${j}`)}>
                  {tc(`consultation.jours.${j}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Champ>
          <div className="grid gap-4 sm:grid-cols-3">
            <Champ id="d-debut" label={t('de')} requis>
              <ListeDeroulante id="d-debut" valeur={v.debut} onChange={choisir('debut')} options={heures} grand />
            </Champ>
            <Champ id="d-fin" label={t('a')} requis erreur={e.fin?.message}>
              <ListeDeroulante id="d-fin" valeur={v.fin} onChange={choisir('fin')} options={heures} invalide={!!e.fin} grand />
            </Champ>
            <Champ id="d-creneau" label={t('creneau')} requis>
              <ListeDeroulante id="d-creneau" valeur={v.creneau} onChange={choisir('creneau')} options={CRENEAUX.map((m) => ({ value: String(m), label: libelleCreneau(m) }))} grand />
            </Champ>
            <Champ id="d-delai" label={t('delai')} requis>
              <ListeDeroulante id="d-delai" valeur={v.delai} onChange={choisir('delai')} options={DELAIS_RESERVATION.map((n) => ({ value: String(n), label: t('delaiOption', { n }) }))} grand />
            </Champ>
            <Champ id="d-annulation" label={t('annulation')} requis>
              <ListeDeroulante id="d-annulation" valeur={v.annulation} onChange={choisir('annulation')} options={DELAIS_RESERVATION.map((n) => ({ value: String(n), label: t('annulationOption', { n }) }))} grand />
            </Champ>
          </div>
          <LigneReglage titre={t('pause')}>
            <Switch checked={v.pause} onCheckedChange={(c) => setValue('pause', c, { shouldDirty: true })} aria-label={t('pause')} />
          </LigneReglage>
          <Champ id="d-ferme" label={t('fermes')} facultatif aide={t('fermesAide')}>
            <div className="flex flex-wrap items-center gap-2">
              <ChampTexte id="d-ferme" type="date" min={aujourdhui} value={nouveauFerme} onChange={(ev) => setNouveauFerme(ev.target.value)} className="w-auto" aria-label={t('jourFerme')} />
              <Button type="button" variant="secondary" onClick={ajouterFerme}>
                {t('ajouterFerme')}
              </Button>
            </div>
          </Champ>
          {v.fermes.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('aucunFerme')}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {v.fermes.map((f) => (
                <li key={f}>
                  <Badge variant="gray" className="h-8 gap-1 pr-1 text-sm">
                    {formaterDate(startOfDay(parseISO(f)), 'longue')}
                    <Button type="button" variant="ghost" size="icon-sm" className="size-6" aria-label={t('retirerFerme', { date: formaterDate(parseISO(f), 'longue') })} onClick={() => setValue('fermes', v.fermes.filter((x) => x !== f), { shouldDirty: true })}>
                      <X />
                    </Button>
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <PiedFormulaire modifie={!!dispo && modifie}>
            <Button type="button" variant="secondary" disabled={!dispo || !modifie} onClick={() => reset(depart())}>
              {t('annuler')}
            </Button>
            <Button type="submit" disabled={!modifie} loading={formState.isSubmitting}>
              {t('enregistrer')}
            </Button>
          </PiedFormulaire>
        </CartePro>
      </form>
    </div>
  )
}
