import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { data, useCollection } from '@/data'
import { useDomainesActivite, useLanguesEmploi } from '@/data/hooks'
import { PhotoConsultant } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { BoutonFichier, CartePro } from '@/shared/blocs/BlocsPro'
import { CaseACocher, Champ, ChampTexte, ListeDeroulante, ListeMultiple, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Expert, ModeIntervention, PrestationConsultant } from '@/shared/types'
import { EXPERIENCES_CONSULTANT, MODES_INTERVENTION, PRESTATIONS_CONSULTANT } from '@/shared/utils/consultation'
import { lireFichier, TAILLE_MAX_PHOTO } from '@/shared/utils/fichiers'
import { aChange } from '@/shared/utils/modifications'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

const MAX_APROPOS = 600

/**
 * Mon profil › Informations : la photo (enregistrée dès qu'elle est choisie),
 * le titre professionnel, l'expérience, les domaines, ce qu'il propose, ses
 * modes d'intervention, ses langues et « À propos de moi » : ce que lit sa page publique.
 */
export function InfosProfil({ moi }: { moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.infos' })
  const { t: tc } = useTranslation()
  const actifs = useDomainesActivite()
  // Ses domaines désactivés depuis restent choisis et affichés.
  const anciens = useCollection('domainesExpertise').filter((d) => moi.domaines.includes(d.id) && !actifs.some((a) => a.id === d.id))
  const domaines = [...actifs, ...anciens]
 const motsDomaine = useMotsClesDomaines()
  const langues = [...new Set([...useLanguesEmploi(), ...(moi.langues ?? [])])]
  const compte = useCollection('comptes').find((c) => c.consultantId === moi.id)
  const schema = useMemo(
    () =>
      z.object({
        titre: z.string().trim().min(3, t('erreurs.titre')),
        experience: z.string().min(1, t('erreurs.experience')),
        domaines: z.array(z.string()).min(1, t('erreurs.domaines')),
        prestations: z.array(z.enum(PRESTATIONS_CONSULTANT)).min(1, t('erreurs.prestations')),
        modes: z.array(z.enum(MODES_INTERVENTION)).min(1, t('erreurs.modes')),
        langues: z.array(z.string()).min(1, t('erreurs.langues')),
        apropos: z.string().trim().max(MAX_APROPOS, t('erreurs.apropos')),
      }),
    [t],
  )
  const depart = () => ({
    titre: moi.titre ?? '',
    experience: moi.experience ?? '',
    domaines: moi.domaines,
    prestations: (moi.prestations ?? []) as PrestationConsultant[],
    modes: (moi.modes ?? []) as ModeIntervention[],
    langues: moi.langues ?? [],
    apropos: moi.apropos ?? '',
  })
  const { register, handleSubmit, watch, setValue, reset, formState } = useForm({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: depart() })
  const e = formState.errors
  const v = watch()
  const modifie = aChange(v, depart())
  const valider = formState.isSubmitted

  const changerPhoto = async (f: File) => {
    if (f.size > TAILLE_MAX_PHOTO) return void toast.error(t('photoTropLourde'))
    try {
      const src = await lireFichier(f)
      await data.update('experts', moi.id, { photo: src })
      if (compte) await data.update('comptes', compte.id, { avatar: src })
      toast.success(t('photoEnregistree'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  const enregistrer = handleSubmit(async (x) => {
    try {
      await data.update('experts', moi.id, { titre: x.titre.trim(), experience: x.experience, domaines: x.domaines, prestations: x.prestations, modes: x.modes, langues: x.langues, apropos: x.apropos.trim() || undefined })
      // Le titre professionnel s'affiche aussi sous son nom, dans le menu du compte.
      if (compte) await data.update('comptes', compte.id, { titre: x.titre.trim() })
      reset(x)
      toast.success(t('enregistre'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  })

  const cocher = <K extends 'prestations' | 'modes'>(champ: K, toutes: readonly (K extends 'prestations' ? PrestationConsultant : ModeIntervention)[], valeur: string, coche: boolean) => {
    const actuelles = v[champ] as string[]
    setValue(champ, toutes.filter((x) => (x === valeur ? coche : actuelles.includes(x))) as never, { shouldValidate: valider, shouldDirty: true })
  }

  return (
    <form noValidate onSubmit={(ev) => void enregistrer(ev)} className="flex flex-col gap-2">
      <CartePro titre={t('photo')}>
        <div className="flex flex-wrap items-center gap-4">
          <PhotoConsultant src={moi.photo || undefined} nom={moi.nom} civilite={moi.civilite} className="size-20 text-xl" />
          <div className="flex flex-col gap-1">
            <BoutonFichier label={t('changerPhoto')} accept=".jpg,.jpeg,.png" onFichier={(f) => void changerPhoto(f)} />
            <span className="text-xs text-muted-foreground">{t('photoAide')}</span>
          </div>
        </div>
      </CartePro>
      <CartePro>
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ id="p-titre" label={t('titre')} requis aide={t('titreAide')} erreur={e.titre?.message}>
            <ChampTexte id="p-titre" maxLength={120} aria-invalid={!!e.titre || undefined} {...register('titre')} />
          </Champ>
          <Champ id="p-experience" label={t('experience')} requis erreur={e.experience?.message}>
            <ListeDeroulante
              id="p-experience"
              valeur={v.experience}
              onChange={(x) => setValue('experience', x, { shouldValidate: valider, shouldDirty: true })}
              options={EXPERIENCES_CONSULTANT.map((x) => ({ value: x, label: tc(`consultation.experiences.${x}`) }))}
              placeholder={t('choisir')}
              invalide={!!e.experience}
              grand
            />
          </Champ>
          <Champ id="p-domaines" label={t('domaines')} requis erreur={e.domaines?.message} className="sm:col-span-2">
            <ListeMultiple recherche={tc('formulaire.rechercherDomaine')} id="p-domaines" valeurs={v.domaines} onChange={(x) => setValue('domaines', x, { shouldValidate: valider, shouldDirty: true })} options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))} placeholder={t('choisir')} invalide={!!e.domaines} grand />
          </Champ>
        </div>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-bold text-foreground">
            {t('propose')} <span className="text-destructive">*</span>
          </legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2.5">
            {PRESTATIONS_CONSULTANT.map((p) => (
              <CaseACocher key={p} label={tc(`consultation.prestations.${p}`)} checked={v.prestations.includes(p)} onCheckedChange={(c) => cocher('prestations', PRESTATIONS_CONSULTANT, p, c === true)} />
            ))}
          </div>
          {e.prestations && <p className="text-xs font-semibold text-destructive">{e.prestations.message}</p>}
        </fieldset>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-bold text-foreground">
            {t('modes')} <span className="text-destructive">*</span>
          </legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2.5">
            {MODES_INTERVENTION.map((m) => (
              <CaseACocher key={m} label={tc(`consultation.modes.${m}`)} checked={v.modes.includes(m)} onCheckedChange={(c) => cocher('modes', MODES_INTERVENTION, m, c === true)} />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t('modesAide')}</p>
          {e.modes && <p className="text-xs font-semibold text-destructive">{e.modes.message}</p>}
        </fieldset>
        <Champ id="p-langues" label={t('langues')} requis erreur={e.langues?.message}>
          <ListeMultiple id="p-langues" valeurs={v.langues} onChange={(x) => setValue('langues', x, { shouldValidate: valider, shouldDirty: true })} options={langues.map((l) => ({ value: l, label: l }))} placeholder={t('choisir')} invalide={!!e.langues} grand />
        </Champ>
        <Champ id="p-apropos" label={t('apropos')} facultatif aide={t('aproposAide', { n: v.apropos.length })} erreur={e.apropos?.message}>
          <Textarea id="p-apropos" rows={5} maxLength={MAX_APROPOS} placeholder={t('aproposExemple')} aria-invalid={!!e.apropos || undefined} {...register('apropos')} />
        </Champ>
      </CartePro>
      <PiedFormulaire modifie={modifie}>
        <Button type="button" variant="secondary" disabled={!modifie} onClick={() => reset(depart())}>
          {t('annuler')}
        </Button>
        <Button type="submit" disabled={!modifie} loading={formState.isSubmitting}>
          {t('enregistrer')}
        </Button>
      </PiedFormulaire>
    </form>
  )
}
