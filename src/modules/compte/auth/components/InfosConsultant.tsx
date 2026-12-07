import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useDomainesActivite } from '@/data/hooks'
import { NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { CaseACocher, Champ, ChampMotDePasse, ChampTelephone, ChampTexte, JaugeMotDePasse, ListeDeroulante, ListeMultiple } from '@/shared/blocs/Formulaire'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import type { Compte, GenreConsultant, Lieu } from '@/shared/types'
import { EXPERIENCES_CONSULTANT, GENRES_CONSULTANT } from '@/shared/utils/consultation'
import { FONCTIONS_ENTREPRISE } from '@/shared/utils/emploi'
import { chiffresDuNumero, numeroValide } from '@/shared/utils/telephone'

const LIEU = ['region', 'departement', 'arrondissement', 'quartier'] as const

/** Ce que l'étape « Infos » d'un consultant transmet à l'inscription. */
export type InfosConsultantSaisies = {
  genre: GenreConsultant
  prenom: string
  nom: string
  raison: string
  sigle: string
  responsable: string
  fonction: string
  titre: string
  domaines: string[]
  experience: string
  telephone: string
  whatsapp: boolean
  email: string
  adresse: string
  motDePasse: string
} & Lieu

/**
 * Étape « Infos » d'un consultant : indépendant ou cabinet de conseil, nom (ou
 * raison sociale, sigle, responsable), titre professionnel, domaines
 * d'expertise (un ou plusieurs), années d'expérience, téléphone, e-mail, lieu
 * d'exercice et mot de passe. Une reprise repart du compte déjà enregistré.
 */
export function InfosConsultant({
  brouillon,
  envoi,
  dejaPris,
  onRetour,
  onValider,
}: {
  brouillon: Compte | null
  envoi: boolean
  /** Le numéro ou l'e-mail est déjà celui d'un autre compte : le message à afficher, sinon rien. */
  dejaPris: (v: { telephone: string; email: string }) => { telephone?: string; email?: string }
  onRetour: () => void
  onValider: (v: InfosConsultantSaisies) => void
}) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription' })
  const { t: tc } = useTranslation()
  const domaines = useDomainesActivite()
  const schema = useMemo(
    () =>
      z
        .object({
          genre: z.enum(GENRES_CONSULTANT),
          prenom: z.string().trim(),
          nom: z.string().trim(),
          raison: z.string().trim(),
          sigle: z.string().trim(),
          responsable: z.string().trim(),
          fonction: z.string(),
          titre: z.string().trim().min(3, t('consultant.erreurs.titre')),
          domaines: z.array(z.string()).min(1, t('consultant.erreurs.domaine')),
          experience: z.string().min(1, t('consultant.erreurs.experience')),
          telephone: z.string().refine(numeroValide, t('errors.phoneFormat')),
          whatsapp: z.boolean(),
          email: z.email(t('errors.email')),
          region: z.string().min(1, tc('geographie.erreurs.region')),
          departement: z.string().min(1, tc('geographie.erreurs.departement')),
          arrondissement: z.string().min(1, tc('geographie.erreurs.arrondissement')),
          quartier: z.string().trim().min(1, tc('geographie.erreurs.quartier')),
          adresse: z.string().trim(),
          motDePasse: z.string().min(8, t('errors.passwordLength')),
          confirmation: z.string(),
        })
        .refine((v) => v.motDePasse === v.confirmation, { path: ['confirmation'], message: t('errors.passwordMatch') })
        .refine((v) => v.genre === 'cabinet' || !!v.prenom, { path: ['prenom'], message: t('errors.prenom') })
        .refine((v) => v.genre === 'cabinet' || !!v.nom, { path: ['nom'], message: t('errors.nom') })
        .refine((v) => v.genre === 'independant' || v.raison.length >= 2, { path: ['raison'], message: t('errors.required') }),
    [t, tc],
  )
  const reprise = brouillon?.role === 'consultant' ? brouillon : null
  const cabinetRepris = reprise?.genreConsultant === 'cabinet'
  const { register, watch, setValue, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      genre: reprise?.genreConsultant ?? ('independant' as GenreConsultant),
      prenom: reprise?.prenom ?? '',
      nom: reprise?.nom ?? '',
      raison: cabinetRepris ? reprise.name : '',
      sigle: reprise?.sigle ?? '',
      responsable: reprise?.responsable ?? '',
      fonction: reprise?.fonction ?? '',
      titre: reprise?.titre ?? '',
      domaines: reprise?.domaines ?? [],
      experience: reprise?.experience ?? '',
      telephone: reprise ? chiffresDuNumero(reprise.telephone).slice(-9) : '',
      whatsapp: reprise?.whatsapp ?? true,
      email: reprise?.identifiant ?? '',
      region: reprise?.region ?? '',
      departement: reprise?.departement ?? '',
      arrondissement: reprise?.arrondissement ?? '',
      quartier: reprise?.quartier ?? '',
      adresse: reprise?.adresse ?? '',
      motDePasse: '',
      confirmation: '',
    },
  })
  const e = formState.errors
  const genre = watch('genre')
  const cabinet = genre === 'cabinet'
  const valider = formState.isSubmitted || Object.keys(e).length > 0
  const lieu: Lieu = { region: watch('region'), departement: watch('departement'), arrondissement: watch('arrondissement'), quartier: watch('quartier') }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit((v) => {
        const pris = dejaPris(v)
        if (pris.telephone) return setError('telephone', { message: pris.telephone })
        if (pris.email) return setError('email', { message: pris.email })
        onValider(v)
      })}
    >
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold text-foreground">{t('consultant.genre')}</legend>
        <RadioGroup value={genre} onValueChange={(v) => setValue('genre', v as GenreConsultant)} aria-label={t('consultant.genre')} className="flex flex-wrap gap-2.5">
          {GENRES_CONSULTANT.map((g) => (
            <RadioGroupOption key={g} value={g}>
              {tc(`consultation.genres.${g}`)}
            </RadioGroupOption>
          ))}
        </RadioGroup>
      </fieldset>

      {cabinet ? (
        <>
          <div className="grid gap-3.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Champ id="insc-raison" label={t('consultant.raison')} requis erreur={e.raison?.message}>
              <ChampTexte id="insc-raison" placeholder={t('consultant.raisonExemple')} aria-invalid={!!e.raison || undefined} {...register('raison')} />
            </Champ>
            <Champ id="insc-sigle" label={t('infos.fields.sigle')}>
              <ChampTexte id="insc-sigle" placeholder={t('consultant.sigleExemple')} {...register('sigle')} />
            </Champ>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Champ id="insc-responsable" label={t('infos.fields.responsable')}>
              <ChampTexte id="insc-responsable" placeholder={t('infos.exemples.responsable')} {...register('responsable')} />
            </Champ>
            <Champ id="insc-fonction" label={t('infos.fields.fonction')}>
              <ListeDeroulante id="insc-fonction" grand valeur={watch('fonction')} onChange={(v) => setValue('fonction', v)} placeholder={t('infos.choisirFonction')} options={FONCTIONS_ENTREPRISE.map((f) => ({ value: f, label: tc(`emploi.fonctions.${f}`) }))} />
            </Champ>
          </div>
        </>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Champ id="insc-prenom" label={t('champs.prenom')} requis erreur={e.prenom?.message}>
            <ChampTexte id="insc-prenom" autoComplete="given-name" placeholder={t('consultant.prenomExemple')} aria-invalid={!!e.prenom || undefined} {...register('prenom')} />
          </Champ>
          <Champ id="insc-nom" label={t('champs.nom')} requis erreur={e.nom?.message}>
            <ChampTexte id="insc-nom" autoComplete="family-name" placeholder={t('consultant.nomExemple')} aria-invalid={!!e.nom || undefined} {...register('nom')} />
          </Champ>
        </div>
      )}

      <Champ id="insc-titre" label={t('consultant.titre')} requis erreur={e.titre?.message} aide={t('consultant.titreAide')}>
        <ChampTexte id="insc-titre" placeholder={t('consultant.titreExemple')} aria-invalid={!!e.titre || undefined} {...register('titre')} />
      </Champ>
      <div className="grid items-start gap-3.5 sm:grid-cols-2">
        <Champ id="insc-domaines" label={t('consultant.domaines')} requis erreur={e.domaines?.message}>
          <ListeMultiple
            id="insc-domaines"
            grand
            valeurs={watch('domaines')}
            onChange={(v) => setValue('domaines', v, { shouldValidate: valider })}
            placeholder={t('entreprise.choisirDomaine')}
            invalide={!!e.domaines}
            options={domaines.map((d) => ({ value: d.id, label: d.nom }))}
          />
        </Champ>
        <Champ id="insc-experience" label={t('consultant.experience')} requis erreur={e.experience?.message}>
          <ListeDeroulante
            id="insc-experience"
            grand
            valeur={watch('experience')}
            onChange={(v) => setValue('experience', v, { shouldValidate: valider })}
            placeholder={t('consultant.choisirExperience')}
            invalide={!!e.experience}
            options={EXPERIENCES_CONSULTANT.map((k) => ({ value: k, label: tc(`consultation.experiences.${k}`) }))}
          />
        </Champ>
      </div>

      <div className="grid items-start gap-3.5 sm:grid-cols-2">
        <Champ id="insc-tel" label={t('infos.fields.telephone')} requis erreur={e.telephone?.message}>
          <ChampTelephone id="insc-tel" autoComplete="tel" aria-invalid={!!e.telephone || undefined} {...register('telephone')} />
          <CaseACocher className="mt-1" label={t('champs.whatsapp')} checked={watch('whatsapp')} onCheckedChange={(v) => setValue('whatsapp', v === true)} />
        </Champ>
        <Champ id="insc-email" label={t('infos.fields.email')} requis erreur={e.email?.message}>
          <ChampTexte id="insc-email" type="email" autoComplete="email" placeholder={t('consultant.emailExemple')} aria-invalid={!!e.email || undefined} {...register('email')} />
        </Champ>
      </div>

      <div className="flex flex-col gap-2.5">
        <ChampsLieu
          grand
          titre={t('consultant.lieu')}
          valeur={lieu}
          onChange={(l) => {
            for (const cle of LIEU) setValue(cle, l[cle], { shouldValidate: valider })
          }}
          erreurs={{ region: e.region?.message, departement: e.departement?.message, arrondissement: e.arrondissement?.message, quartier: e.quartier?.message }}
        />
        <Champ id="insc-adresse" label={t('infos.fields.adresse')}>
          <ChampTexte id="insc-adresse" placeholder={t('infos.exemples.adresse')} {...register('adresse')} />
        </Champ>
      </div>

      <div className="grid items-start gap-3.5 sm:grid-cols-2">
        <Champ id="insc-mdp" label={t('infos.fields.motDePasse')} requis erreur={e.motDePasse?.message}>
          <ChampMotDePasse id="insc-mdp" autoComplete="new-password" aria-invalid={!!e.motDePasse || undefined} {...register('motDePasse')} />
          <JaugeMotDePasse motDePasse={watch('motDePasse')} aide={t('champs.motDePasseAide')} />
        </Champ>
        <Champ id="insc-confirmation" label={t('infos.fields.confirmation')} requis erreur={e.confirmation?.message}>
          <ChampMotDePasse id="insc-confirmation" autoComplete="new-password" aria-invalid={!!e.confirmation || undefined} {...register('confirmation')} />
        </Champ>
      </div>
      <NavigationEtapes onRetour={onRetour} suivant={t('recevoirCode')} envoi={envoi} />
    </form>
  )
}
