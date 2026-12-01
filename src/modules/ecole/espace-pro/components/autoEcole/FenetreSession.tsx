import { useId, useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { data } from '@/data'
import { Champ, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { Input } from '@/shared/shadcn/input'
import type { PermisCode, SessionAutoEcole } from '@/shared/types'
import { dateDesDonnees, jourISO, lireDateFrancaise } from '@/shared/utils/dates'
import { DUREES_SESSION, HEURES_SESSION, JOURS_SESSION, lireSession } from '@/modules/ecole/espace-pro/proSessions'

/**
 * Ajouter ou modifier une session de permis (Planning de l'espace pro d'une
 * auto-école) : permis, date de début, jours, horaires, durée, places.
 * Enregistrée dans `sessions` ; elle s'affiche dans l'onglet Planning de sa fiche.
 */
export function FenetreSession({ open, autoEcoleId, permis, session, onClose }: { open: boolean; autoEcoleId: string; permis: PermisCode[]; session: SessionAutoEcole | null; onClose: () => void }) {
  const { t } = useTranslation('pro', { keyPrefix: 'autoEcole.planning' })
  const { t: td } = useTranslation('driving-schools')
  const { t: tp } = useTranslation('pro')
  const id = useId()
  const schema = useMemo(
    () =>
      z
        .object({
          permis: z.string().min(1, t('erreurs.permis')),
          debut: z.string().min(1, t('erreurs.debut')),
          jours: z.string().min(1),
          de: z.string().min(1),
          a: z.string().min(1),
          duree: z.string().min(1),
          places: z.string().refine((v) => Number(v) >= 1 && Number(v) <= 99, t('erreurs.places')),
        })
        .refine((v) => Number(v.a) > Number(v.de), { path: ['a'], message: t('erreurs.horaires') }),
    [t],
  )
  type Valeurs = z.infer<typeof schema>
  const depart = (): Valeurs => {
    const lu = session ? lireSession(session) : null
    const d = session ? lireDateFrancaise(session.debut) : undefined
    return { permis: session?.permis ?? permis[0] ?? '', debut: d ? jourISO(d) : '', jours: lu?.jours ?? JOURS_SESSION[0].valeur, de: lu?.de ?? '08', a: lu?.a ?? '12', duree: lu?.duree ?? '2', places: String(session?.places ?? 10) }
  }
  const { control, register, handleSubmit, formState, reset } = useForm<Valeurs>({ resolver: zodResolver(schema), values: open ? depart() : undefined })
  const erreurs = formState.errors

  const fermer = () => {
    reset()
    onClose()
  }
  const enregistrer = async (v: Valeurs) => {
    const ligne = {
      autoEcoleId,
      permis: v.permis as PermisCode,
      // La date est gardée en français, comme toutes les dates des données (« 15 déc. 2026 »).
      debut: dateDesDonnees(new Date(`${v.debut}T00:00:00`)),
      horaires: [v.jours, `${v.de}h – ${v.a}h`],
      duree: `≈ ${v.duree} mois`,
      places: Number(v.places),
    }
    if (session) await data.update('sessions', session.id, ligne)
    else await data.create('sessions', ligne, 'session')
    toast.success(t(session ? 'modifiee' : 'ajoutee'))
    fermer()
  }
  const heures = HEURES_SESSION.map((h) => ({ value: h, label: td('sessions.hour', { h }) }))
  return (
    <Dialog open={open} onOpenChange={(o) => !o && fermer()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto sm:max-w-[520px]">
        <DialogHeader className="text-left">
          <DialogTitle>{t(session ? 'modifierTitre' : 'ajouterTitre')}</DialogTitle>
          <DialogDescription>{t('fenetreAide')}</DialogDescription>
        </DialogHeader>
        <form id={`${id}-form`} noValidate onSubmit={handleSubmit(enregistrer)} className="grid gap-3.5 sm:grid-cols-2">
          <Champ id={`${id}-permis`} label={t('champs.permis')} requis erreur={erreurs.permis?.message}>
            <Controller control={control} name="permis" render={({ field }) => <ListeDeroulante id={`${id}-permis`} valeur={field.value} onChange={field.onChange} invalide={!!erreurs.permis} options={permis.map((c) => ({ value: c, label: td('common.licenceTitle', { code: c, name: td(`permis.${c}.name`) }) }))} />} />
          </Champ>
          <Champ id={`${id}-debut`} label={t('champs.debut')} requis erreur={erreurs.debut?.message}>
            <Input id={`${id}-debut`} type="date" aria-invalid={!!erreurs.debut || undefined} {...register('debut')} />
          </Champ>
          <Champ id={`${id}-jours`} label={t('champs.jours')} requis>
            <Controller control={control} name="jours" render={({ field }) => <ListeDeroulante id={`${id}-jours`} valeur={field.value} onChange={field.onChange} options={JOURS_SESSION.map((j) => ({ value: j.valeur, label: td(`sessions.days.${j.cle}`) }))} />} />
          </Champ>
          <Champ id={`${id}-duree`} label={t('champs.duree')} requis>
            <Controller control={control} name="duree" render={({ field }) => <ListeDeroulante id={`${id}-duree`} valeur={field.value} onChange={field.onChange} options={DUREES_SESSION.map((n) => ({ value: n, label: td('sessions.duration', { count: Number(n) }) }))} />} />
          </Champ>
          <Champ id={`${id}-de`} label={t('champs.de')} requis>
            <Controller control={control} name="de" render={({ field }) => <ListeDeroulante id={`${id}-de`} valeur={field.value} onChange={field.onChange} options={heures} />} />
          </Champ>
          <Champ id={`${id}-a`} label={t('champs.a')} requis erreur={erreurs.a?.message}>
            <Controller control={control} name="a" render={({ field }) => <ListeDeroulante id={`${id}-a`} valeur={field.value} onChange={field.onChange} invalide={!!erreurs.a} options={heures} />} />
          </Champ>
          <Champ id={`${id}-places`} label={t('champs.places')} requis erreur={erreurs.places?.message}>
            <Input id={`${id}-places`} type="number" inputMode="numeric" min={1} max={99} aria-invalid={!!erreurs.places || undefined} {...register('places')} />
          </Champ>
        </form>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={fermer}>
            {tp('commun.annuler')}
          </Button>
          <Button type="submit" form={`${id}-form`} loading={formState.isSubmitting}>
            {tp('commun.enregistrer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
