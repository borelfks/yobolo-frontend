import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useDomainesActivite, useLanguesEmploi } from '@/data/hooks'
import { NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { NouveauMotDePasse } from '@/modules/compte/auth/components/NouveauMotDePasse'
import { CaseACocher, Champ, ChampTelephone, ChampTexte, ListeDeroulante, ListeMultiple } from '@/shared/blocs/Formulaire'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Compte, Lieu, ModeIntervention, PrestationConsultant } from '@/shared/types'
import { EXPERIENCES_CONSULTANT, MODES_INTERVENTION, PRESTATIONS_CONSULTANT } from '@/shared/utils/consultation'
import { CIVILITES, NATIONALITES } from '@/shared/utils/personne'
import { chiffresDuNumero, numeroValide } from '@/shared/utils/telephone'
import { champCivilite, type CiviliteSaisie } from '@/shared/utils/civilite'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

const LIEU = ['region', 'departement', 'arrondissement', 'quartier'] as const
/** Les deux étapes que couvre ce formulaire ; les champs de « Infos » sont vérifiés avant de passer à « Activité ». */
export type PartieConsultant = 'infos' | 'activite'
/** Longueur maximale de « À propos de moi ». */
const APROPOS_MAX = 600
const CHAMPS_INFOS = ['prenom', 'nom', 'civilite', 'nationalite', ...LIEU, 'adresse', 'telephone', 'whatsapp', 'email', 'motDePasse', 'confirmation'] as const

/** Ce que l'étape « Infos » d'un consultant transmet à l'inscription. */
export type InfosConsultantSaisies = {
  prenom: string
  nom: string
  civilite: CiviliteSaisie
  nationalite: string
  titre: string
  domaines: string[]
  experience: string
  prestations: PrestationConsultant[]
  modes: ModeIntervention[]
  langues: string[]
  apropos: string
  telephone: string
  whatsapp: boolean
  email: string
  adresse: string
  motDePasse: string
} & Lieu

/**
 * Les étapes « Infos » et « Activité » de l'inscription d'un consultant : un
 * consultant est une personne (décision du 2026-12-07) ; un seul formulaire,
 * gardé d'une étape à l'autre.
 * Infos : nom, civilité, nationalité, lieu, téléphone et e-mail, mot de passe ;
 * Activité : titre, domaines, expérience, ce qu'il propose, mode d'intervention, langues de
 * travail, « À propos de moi » (son profil dans les images du client), puis le code et les justificatifs.
 */
export function InfosConsultant({
  partie,
  onPartie,
  reprise,
  envoi,
  dejaPris,
  onValider,
}: {
  partie: PartieConsultant
  /** Aller à l'étape d'avant (jusqu'au choix du profil) ou à la suivante. */
  onPartie: (etape: PartieConsultant | 'profil') => void
  /** Le compte déjà enregistré (retour à cette étape) : il remplit le formulaire. */
  reprise: Compte | null
  envoi: boolean
  /** Le numéro ou l'e-mail déjà utilisé par un autre compte. */
  dejaPris: (v: { telephone: string; email: string }) => { telephone?: string; email?: string }
  onValider: (v: InfosConsultantSaisies) => void
}) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription' })
  const { t: tc } = useTranslation()
  const domaines = useDomainesActivite()
 const motsDomaine = useMotsClesDomaines()
  const langues = useLanguesEmploi()
  const schema = useMemo(
    () =>
      z
        .object({
          prenom: z.string().trim().min(1, t('errors.prenom')),
          nom: z.string().trim().min(1, t('errors.nom')),
          civilite: champCivilite(t('errors.civilite')),
          nationalite: z.string().min(1, t('errors.nationalite')),
          titre: z.string().trim().min(3, t('consultant.erreurs.titre')),
          domaines: z.array(z.string()).min(1, t('consultant.erreurs.domaine')),
          experience: z.string().min(1, t('consultant.erreurs.experience')),
          prestations: z.array(z.enum(PRESTATIONS_CONSULTANT)).min(1, t('consultant.erreurs.prestations')),
          modes: z.array(z.enum(MODES_INTERVENTION)).min(1, t('consultant.erreurs.modes')),
          langues: z.array(z.string()).min(1, t('consultant.erreurs.langues')),
          apropos: z.string().trim().max(APROPOS_MAX),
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
        .refine((v) => v.motDePasse === v.confirmation, { path: ['confirmation'], message: t('errors.passwordMatch') }),
    [t, tc],
  )
  const { register, watch, setValue, getValues, setError, handleSubmit, trigger, formState } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      prenom: reprise?.prenom ?? '',
      nom: reprise?.nom ?? '',
      civilite: (reprise?.civilite ?? '') as CiviliteSaisie,
      nationalite: reprise?.nationalite ?? '',
      titre: reprise?.titre ?? '',
      domaines: reprise?.domaines ?? [],
      experience: reprise?.experience ?? '',
      prestations: reprise?.prestations ?? [],
      modes: reprise?.modes ?? [],
      langues: reprise?.langues ?? [],
      apropos: reprise?.apropos ?? '',
      telephone: reprise ? chiffresDuNumero(reprise.telephone).slice(-9) : '',
      whatsapp: reprise?.whatsapp ?? true,
      // Une personne inscrite sans e-mail a son numéro pour identifiant.
      email: reprise?.identifiant.includes('@') ? reprise.identifiant : '',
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
  const valider = formState.isSubmitted || Object.keys(e).length > 0
  const lieu: Lieu = {
    region: watch('region'),
    departement: watch('departement'),
    arrondissement: watch('arrondissement'),
    quartier: watch('quartier'),
  }
  const prestations = watch('prestations')
  const modes = watch('modes')
  const apropos = watch('apropos')

  // « Infos » : ses champs sont vérifiés (avec la confirmation du mot de passe et les identifiants déjà pris) avant « Activité ».
  const suivante = async () => {
    if (!(await trigger([...CHAMPS_INFOS]))) return
    const v = getValues()
    if (v.motDePasse !== v.confirmation) return setError('confirmation', { message: t('errors.passwordMatch') })
    const pris = dejaPris(v)
    if (pris.telephone) return setError('telephone', { message: pris.telephone })
    if (pris.email) return setError('email', { message: pris.email })
    onPartie('activite')
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(ev) => {
        if (partie === 'infos') {
          ev.preventDefault()
          void suivante()
          return
        }
        void handleSubmit(({ confirmation: _c, ...v }) => onValider(v))(ev)
      }}
    >
      {partie === 'infos' && (
        <>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Champ id="insc-prenom" label={t('champs.prenom')} requis erreur={e.prenom?.message}>
              <ChampTexte id="insc-prenom" autoComplete="given-name" placeholder={t('consultant.prenomExemple')} aria-invalid={!!e.prenom || undefined} {...register('prenom')} />
            </Champ>
            <Champ id="insc-nom" label={t('champs.nom')} requis erreur={e.nom?.message}>
              <ChampTexte id="insc-nom" autoComplete="family-name" placeholder={t('consultant.nomExemple')} aria-invalid={!!e.nom || undefined} {...register('nom')} />
            </Champ>
          </div>
          <fieldset className="flex flex-col gap-1.5" aria-invalid={!!e.civilite || undefined}>
            <legend className="mb-1.5 text-sm font-bold text-foreground">{t('champs.civilite')}</legend>
            <RadioGroup value={watch('civilite')} onValueChange={(v) => setValue('civilite', v as CiviliteSaisie, { shouldValidate: true })} aria-label={t('champs.civilite')} className="flex flex-wrap gap-2.5">
              {CIVILITES.map((c) => (
                <RadioGroupOption key={c} value={c}>
                  {tc(`personne.civilites.${c}`)}
                </RadioGroupOption>
              ))}
            </RadioGroup>
            {e.civilite?.message && <p className="text-xs font-semibold text-destructive">{e.civilite?.message}</p>}
          </fieldset>
          <Champ id="insc-nationalite" label={t('champs.nationalite')} requis erreur={e.nationalite?.message}>
            <ListeDeroulante
              id="insc-nationalite"
              grand
              valeur={watch('nationalite')}
              onChange={(v) => setValue('nationalite', v, { shouldValidate: valider })}
              placeholder={t('champs.choisirNationalite')}
              invalide={!!e.nationalite}
              options={NATIONALITES.map((n) => ({
                value: n,
                label: tc(`personne.nationalites.${n}`),
              }))}
            />
          </Champ>
          <ChampsLieu
            grand
            titre={t('consultant.lieu')}
            valeur={lieu}
            onChange={(l) => {
              for (const cle of LIEU) setValue(cle, l[cle], { shouldValidate: valider })
            }}
            erreurs={{
              region: e.region?.message,
              departement: e.departement?.message,
              arrondissement: e.arrondissement?.message,
              quartier: e.quartier?.message,
            }}
          />
          <Champ id="insc-adresse" label={t('infos.fields.adresse')}>
            <ChampTexte id="insc-adresse" placeholder={t('infos.exemples.adresse')} {...register('adresse')} />
          </Champ>
          <div className="grid items-start gap-3.5 sm:grid-cols-2">
            <Champ id="insc-tel" label={t('infos.fields.telephone')} requis erreur={e.telephone?.message}>
              <ChampTelephone id="insc-tel" autoComplete="tel" aria-invalid={!!e.telephone || undefined} {...register('telephone')} />
              <CaseACocher className="mt-1" label={t('champs.whatsapp')} checked={watch('whatsapp')} onCheckedChange={(v) => setValue('whatsapp', v === true)} />
            </Champ>
            <Champ id="insc-email" label={t('infos.fields.email')} requis erreur={e.email?.message}>
              <ChampTexte id="insc-email" type="email" autoComplete="email" placeholder={t('consultant.emailExemple')} aria-invalid={!!e.email || undefined} {...register('email')} />
            </Champ>
          </div>
          <NouveauMotDePasse id="insc-consultant" motDePasse={register('motDePasse')} confirmation={register('confirmation')} valeur={watch('motDePasse')} erreurs={{ motDePasse: e.motDePasse?.message, confirmation: e.confirmation?.message }} />
        </>
      )}
      {partie === 'activite' && (
        <>
          <Champ id="insc-titre" label={t('consultant.titre')} requis erreur={e.titre?.message} aide={t('consultant.titreAide')}>
            <ChampTexte id="insc-titre" placeholder={t('consultant.titreExemple')} aria-invalid={!!e.titre || undefined} {...register('titre')} />
          </Champ>
          <div className="grid items-start gap-3.5 sm:grid-cols-2">
            <Champ id="insc-domaines" label={t('consultant.domaines')} requis erreur={e.domaines?.message}>
              <ListeMultiple
                id="insc-domaines"
                recherche={tc('formulaire.rechercherDomaine')}
                grand
                valeurs={watch('domaines')}
                onChange={(v) => setValue('domaines', v, { shouldValidate: valider })}
                placeholder={t('entreprise.choisirDomaine')}
                invalide={!!e.domaines}
                options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))}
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
                options={EXPERIENCES_CONSULTANT.map((k) => ({
                  value: k,
                  label: tc(`consultation.experiences.${k}`),
                }))}
              />
            </Champ>
          </div>
          <fieldset className="flex flex-col gap-1.5" aria-invalid={!!e.prestations || undefined}>
            <legend className="mb-1.5 text-sm font-bold text-foreground">
              {t('consultant.prestations')} <span className="text-destructive">*</span>
            </legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2.5">
              {PRESTATIONS_CONSULTANT.map((p) => (
                <CaseACocher
                  key={p}
                  label={tc(`consultation.prestations.${p}`)}
                  checked={prestations.includes(p)}
                  onCheckedChange={(coche) =>
                    setValue(
                      'prestations',
                      PRESTATIONS_CONSULTANT.filter((x) => (x === p ? coche === true : prestations.includes(x))),
                      { shouldValidate: valider },
                    )
                  }
                />
              ))}
            </div>
            {e.prestations && <p className="text-xs font-semibold text-destructive">{e.prestations.message}</p>}
          </fieldset>
          <fieldset className="flex flex-col gap-1.5" aria-invalid={!!e.modes || undefined}>
            <legend className="mb-1.5 text-sm font-bold text-foreground">
              {t('consultant.modes')} <span className="text-destructive">*</span>
            </legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2.5">
              {MODES_INTERVENTION.map((m) => (
                <CaseACocher
                  key={m}
                  label={tc(`consultation.modes.${m}`)}
                  checked={modes.includes(m)}
                  onCheckedChange={(coche) =>
                    setValue(
                      'modes',
                      MODES_INTERVENTION.filter((x) => (x === m ? coche === true : modes.includes(x))),
                      { shouldValidate: valider },
                    )
                  }
                />
              ))}
            </div>
            {e.modes && <p className="text-xs font-semibold text-destructive">{e.modes.message}</p>}
          </fieldset>
          <Champ id="insc-langues" label={t('consultant.langues')} requis erreur={e.langues?.message}>
            <ListeMultiple
              id="insc-langues"
              grand
              valeurs={watch('langues')}
              onChange={(v) => setValue('langues', v, { shouldValidate: valider })}
              placeholder={t('consultant.choisirLangues')}
              invalide={!!e.langues}
              options={langues.map((l) => ({ value: l, label: l }))}
            />
          </Champ>
          <Champ
            id="insc-apropos"
            label={t('consultant.apropos')}
            facultatif
            aide={t('consultant.aproposAide', {
              n: apropos.length,
              max: APROPOS_MAX,
            })}
          >
            <Textarea id="insc-apropos" rows={4} maxLength={APROPOS_MAX} placeholder={t('consultant.aproposExemple')} {...register('apropos')} />
          </Champ>
        </>
      )}
      <NavigationEtapes onRetour={() => onPartie(partie === 'infos' ? 'profil' : 'infos')} suivant={partie === 'infos' ? t('continue') : t('recevoirCode')} envoi={envoi} />
    </form>
  )
}
