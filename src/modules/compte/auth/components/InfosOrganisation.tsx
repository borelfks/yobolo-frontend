import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useDomainesActivite } from '@/data/hooks'
import { FONCTIONS, type TypeEtablissement } from '@/modules/compte/auth/authInscription'
import { ChoixTypeEtablissement, NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { NouveauMotDePasse } from '@/modules/compte/auth/components/NouveauMotDePasse'
import { CaseACocher, Champ, ChampTelephone, ChampTexte, ListeDeroulante, ListeMultiple } from '@/shared/blocs/Formulaire'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import type { Lieu } from '@/shared/types'
import { FONCTIONS_ENTREPRISE, TAILLES_ENTREPRISE } from '@/shared/utils/emploi'
import { numeroValide } from '@/shared/utils/telephone'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

const LIEU = ['region', 'departement', 'arrondissement', 'quartier'] as const

/** Ce que l'étape « Infos » d'une école ou d'une entreprise transmet à l'inscription. */
export type InfosOrganisationSaisies = {
  nom: string
  sigle: string
  responsable: string
  fonction: string
  telephone: string
  whatsapp: boolean
  email: string
  adresse: string
  domaines: string[]
  taille: string
  motDePasse: string
} & Lieu

/**
 * L'étape « Infos » d'une école (type d'établissement en liste) ou d'une
 * entreprise (domaines, taille) : nom, sigle, responsable et sa fonction,
 * téléphone, e-mail, lieu, adresse et le mot de passe du compte (chaque compte
 * a ses identifiants, demande du 2026-12-26). `valeurs` : la saisie gardée
 * quand on revient à cette étape ; `dejaPris` : le numéro ou l'e-mail déjà
 * utilisé par un autre compte.
 */
export function InfosOrganisation({
  entreprise,
  typeEtab,
  onTypeEtab,
  valeurs,
  envoi,
  dejaPris,
  onRetour,
  onValider,
}: {
  entreprise: boolean
  typeEtab: TypeEtablissement
  onTypeEtab: (t: TypeEtablissement) => void
  valeurs: Partial<InfosOrganisationSaisies>
  envoi: boolean
  dejaPris: (v: { telephone: string; email: string }) => { telephone?: string; email?: string }
  onRetour: () => void
  onValider: (v: InfosOrganisationSaisies) => void
}) {
  const { t } = useTranslation('auth')
  const { t: tc } = useTranslation('common')
  const domaines = useDomainesActivite()
 const motsDomaine = useMotsClesDomaines()
  const schema = useMemo(
    () =>
      z
        .object({
          nom: z.string().trim().min(2, t('inscription.errors.required')),
          sigle: z.string().trim(),
          responsable: z.string().trim(),
          fonction: z.string(),
          telephone: z.string().refine(numeroValide, t('inscription.errors.phoneFormat')),
          whatsapp: z.boolean(),
          email: z.email(t('inscription.errors.email')),
          region: z.string().min(1, tc('geographie.erreurs.region')),
          departement: z.string().min(1, tc('geographie.erreurs.departement')),
          arrondissement: z.string().min(1, tc('geographie.erreurs.arrondissement')),
          quartier: z.string().trim().min(1, tc('geographie.erreurs.quartier')),
          adresse: z.string().trim(),
          domaines: z.array(z.string()),
          taille: z.string(),
          motDePasse: z.string().min(8, t('inscription.errors.passwordLength')),
          confirmation: z.string(),
        })
        .refine((v) => v.motDePasse === v.confirmation, { path: ['confirmation'], message: t('inscription.errors.passwordMatch') })
        .refine((v) => !entreprise || v.domaines.length > 0, { path: ['domaines'], message: t('inscription.entreprise.erreurs.domaine') })
        .refine((v) => !entreprise || !!v.taille, { path: ['taille'], message: t('inscription.entreprise.erreurs.taille') }),
    [t, tc, entreprise],
  )
  const { register, watch, setValue, handleSubmit, formState, setError } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      nom: valeurs.nom ?? '',
      sigle: valeurs.sigle ?? '',
      responsable: valeurs.responsable ?? '',
      fonction: valeurs.fonction ?? '',
      telephone: valeurs.telephone ?? '',
      whatsapp: valeurs.whatsapp ?? true,
      email: valeurs.email ?? '',
      region: valeurs.region ?? '',
      departement: valeurs.departement ?? '',
      arrondissement: valeurs.arrondissement ?? '',
      quartier: valeurs.quartier ?? '',
      adresse: valeurs.adresse ?? '',
      domaines: valeurs.domaines ?? [],
      taille: valeurs.taille ?? '',
      motDePasse: '',
      confirmation: '',
    },
  })
  const ee = formState.errors
  const valider = formState.isSubmitted || Object.keys(ee).length > 0
  const lieu: Lieu = { region: watch('region'), departement: watch('departement'), arrondissement: watch('arrondissement'), quartier: watch('quartier') }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit(({ confirmation: _c, ...v }) => {
        const pris = dejaPris(v)
        if (pris.telephone) return setError('telephone', { message: pris.telephone })
        if (pris.email) return setError('email', { message: pris.email })
        onValider(v)
      })}
    >
      {!entreprise && <ChoixTypeEtablissement valeur={typeEtab} onChange={onTypeEtab} />}
      <div className="grid gap-3.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Champ id="insc-etab" label={entreprise ? t('inscription.entreprise.nom') : t('inscription.infos.fields.nom')} requis={entreprise} erreur={ee.nom?.message}>
          <ChampTexte id="insc-etab" placeholder={entreprise ? t('inscription.entreprise.nomExemple') : t(typeEtab === 'auto' ? 'inscription.infos.exemples.nomAuto' : 'inscription.infos.exemples.nom')} aria-invalid={!!ee.nom || undefined} {...register('nom')} />
        </Champ>
        <Champ id="insc-sigle" label={t('inscription.infos.fields.sigle')}>
          <ChampTexte id="insc-sigle" placeholder={entreprise ? t('inscription.entreprise.sigleExemple') : t('inscription.infos.exemples.sigle')} {...register('sigle')} />
        </Champ>
      </div>
      {entreprise && (
        <div className="grid items-start gap-3.5 sm:grid-cols-2">
          <Champ id="insc-domaines" label={t('inscription.entreprise.domaine')} requis erreur={ee.domaines?.message}>
            <ListeMultiple
              id="insc-domaines"
              recherche={tc('formulaire.rechercherDomaine')}
              grand
              valeurs={watch('domaines')}
              onChange={(v) => setValue('domaines', v, { shouldValidate: formState.isSubmitted })}
              placeholder={t('inscription.entreprise.choisirDomaine')}
              invalide={!!ee.domaines}
              options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))}
            />
          </Champ>
          <Champ id="insc-taille" label={t('inscription.entreprise.taille')} requis erreur={ee.taille?.message}>
            <ListeDeroulante
              id="insc-taille"
              grand
              valeur={watch('taille')}
              onChange={(v) => setValue('taille', v, { shouldValidate: formState.isSubmitted })}
              placeholder={t('inscription.entreprise.choisirTaille')}
              invalide={!!ee.taille}
              options={TAILLES_ENTREPRISE.map((k) => ({ value: k, label: tc(`emploi.tailles.${k}`) }))}
            />
          </Champ>
        </div>
      )}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Champ id="insc-responsable" label={t('inscription.infos.fields.responsable')}>
          <ChampTexte id="insc-responsable" placeholder={t('inscription.infos.exemples.responsable')} {...register('responsable')} />
        </Champ>
        <Champ id="insc-fonction" label={t('inscription.infos.fields.fonction')}>
          <ListeDeroulante
            id="insc-fonction"
            grand
            valeur={watch('fonction')}
            onChange={(v) => setValue('fonction', v)}
            placeholder={t('inscription.infos.choisirFonction')}
            options={entreprise ? FONCTIONS_ENTREPRISE.map((f) => ({ value: f, label: tc(`emploi.fonctions.${f}`) })) : FONCTIONS.map((f) => ({ value: f, label: t(`inscription.fonctions.${f}`) }))}
          />
        </Champ>
      </div>
      <div className="grid items-start gap-3.5 sm:grid-cols-2">
        <Champ id="insc-etab-tel" label={t('inscription.infos.fields.telephone')} erreur={ee.telephone?.message}>
          <ChampTelephone id="insc-etab-tel" autoComplete="tel" aria-invalid={!!ee.telephone || undefined} {...register('telephone')} />
          <CaseACocher className="mt-1" label={t('inscription.champs.whatsapp')} checked={watch('whatsapp')} onCheckedChange={(v) => setValue('whatsapp', v === true)} />
        </Champ>
        <Champ id="insc-etab-email" label={t('inscription.infos.fields.email')} erreur={ee.email?.message}>
          <ChampTexte id="insc-etab-email" type="email" autoComplete="email" placeholder={entreprise ? t('inscription.entreprise.emailExemple') : t('inscription.infos.exemples.email')} aria-invalid={!!ee.email || undefined} {...register('email')} />
        </Champ>
      </div>
      <div className="flex flex-col gap-2.5">
        <ChampsLieu
          grand
          titre={entreprise ? t('inscription.entreprise.lieu') : t('inscription.champs.lieu')}
          valeur={lieu}
          onChange={(l) => {
            for (const cle of LIEU) setValue(cle, l[cle], { shouldValidate: valider })
          }}
          erreurs={{ region: ee.region?.message, departement: ee.departement?.message, arrondissement: ee.arrondissement?.message, quartier: ee.quartier?.message }}
        />
        <Champ id="insc-adresse" label={t('inscription.infos.fields.adresse')}>
          <ChampTexte id="insc-adresse" placeholder={t('inscription.infos.exemples.adresse')} {...register('adresse')} />
        </Champ>
      </div>
      <NouveauMotDePasse id="insc-etab" motDePasse={register('motDePasse')} confirmation={register('confirmation')} valeur={watch('motDePasse')} erreurs={{ motDePasse: ee.motDePasse?.message, confirmation: ee.confirmation?.message }} />
      <NavigationEtapes onRetour={onRetour} suivant={t('inscription.recevoirCode')} envoi={envoi} />
    </form>
  )
}
