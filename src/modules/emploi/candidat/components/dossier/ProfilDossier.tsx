import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowRight, BriefcaseBusiness, CircleCheck, UserRound } from 'lucide-react'
import { data, useCollection } from '@/data'
import { useComptes, useDomainesActivite, useNomenclature, useRegions, useVillesDuDecoupage } from '@/data/hooks'
import { ConfirmerNumero } from '@/modules/compte/auth/components/ConfirmerNumero'
import { useMotsClesFilieres } from '@/shared/hooks/useMotsClesFilieres'
import { enregistrerProfil } from '@/modules/emploi/candidat/candidatProfil'
import { EnTeteDossier } from '@/modules/emploi/candidat/components/dossier/EnTeteDossier'
import { CadrePhoto } from '@/shared/blocs/CadrePhoto'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { CaseACocher, Champ, ChampTelephone, Encadre, ListeDeroulante, ListeEtiquettes, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import type { Compte, ProfilPro } from '@/shared/types'
import { allerALErreur } from '@/shared/utils/erreurs'
import { CONTRATS, DISPONIBILITES, EXPERIENCES } from '@/shared/utils/emploi'
import { aChange } from '@/shared/utils/modifications'
import { normaliserIdentifiant } from '@/shared/utils/motDePasse'
import { actifsDansLOrdre } from '@/shared/utils/referentiels'
import { ROUTES } from '@/shared/utils/routes'
import { chiffresDuNumero, formaterNumero, numeroValide } from '@/shared/utils/telephone'

/** Une valeur choisie en tête de liste, les autres gardées derrière (un profil peut avoir plusieurs métiers, domaines, filières). */
const enTete = (v: string, liste: string[] = []) => (v ? [v, ...liste.slice(1).filter((x) => x !== v)] : liste)

/**
 * « Créer mon profil candidat », étape 1 du dossier (image du client,
 * 2026-12-28) : les informations personnelles (la photo du profil professionnel,
 * à lui, qui ne change pas celle du compte ; nom, prénom, date de
 * naissance, pays, ville, téléphone, e-mail : celles du compte) et le projet
 * professionnel (un ou plusieurs métiers recherchés, filière, domaine, niveau d'expérience,
 * disponibilité, type de projet : le profil professionnel, les mêmes que « Modifier mon profil »). « Enregistrer le brouillon » garde
 * la saisie ; « Enregistrer et continuer » la vérifie et mène aux justificatifs.
 * Un nouveau téléphone est confirmé par un code (`ConfirmerNumero`, comme Mon
 * profil) ; la ville se cherche parmi celles du découpage géographique de l'admin.
 */
export function ProfilDossier({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const comptes = useComptes()
  const regions = useRegions()
  // Les choix actifs, et ceux du profil désactivés depuis (ils restent choisis).
  const tousDomaines = useCollection('domainesExpertise')
  const actifs = useDomainesActivite()
  const domaines = [...actifs, ...tousDomaines.filter((d) => profil?.domaines.includes(d.id) && !actifs.some((a) => a.id === d.id))]
  const nomenclature = useNomenclature()
  // La filière se trouve aussi par ses spécialités, ses options et son domaine ; c'est elle qui est choisie.
  const motsCles = useMotsClesFilieres()
  const filieres = [...actifsDansLOrdre(nomenclature), ...nomenclature.filter((e) => profil?.filieres?.includes(e.id) && !actifsDansLOrdre(nomenclature).includes(e))].filter((e) => e.niveau === 'filiere')
  const pays = [...new Set(regions.map((r) => r.pays).filter((p): p is string => !!p))]
  const paysDuCompte = regions.find((r) => r.id === compte.region || r.nom === compte.region)?.pays

  const schema = useMemo(
    () =>
      z.object({
        nom: z.string().trim().min(1, t('erreurs.nom')),
        prenom: z.string().trim().min(1, t('erreurs.prenom')),
        naissance: z.string(),
        photo: z.string(),
        pays: z.string().min(1, t('erreurs.pays')),
        ville: z.string().min(1, t('erreurs.ville')),
        telephone: z.string().refine(numeroValide, t('erreurs.telephone')),
        email: z.string().trim().min(1, t('erreurs.email')).refine((v) => z.email().safeParse(v).success, t('erreurs.emailInvalide')),
        metiers: z.array(z.string()).min(1, t('erreurs.metier')),
        filiere: z.string().min(1, t('erreurs.filiere')),
        domaine: z.string().min(1, t('erreurs.domaine')),
        experience: z.string().min(1, t('erreurs.experience')),
        disponibilite: z.string().min(1, t('erreurs.disponibilite')),
        contrats: z.array(z.string()).min(1, t('erreurs.contrats')),
      }),
    [t],
  )
  type Valeurs = z.infer<typeof schema>
  // Un ancien compte n'a que « name » : le prénom et le nom s'en déduisent.
  const [prenomDeduit = '', ...reste] = compte.name.split(' ')
  const paysDepart = profil?.pays ?? paysDuCompte ?? (pays.length === 1 ? pays[0] : '')
  const villeDepart = profil?.ville ?? compte.ville ?? ''
  const depart: Valeurs = {
    nom: compte.nom ?? reste.join(' '),
    prenom: compte.prenom ?? prenomDeduit,
    naissance: compte.naissance ?? '',
    // La photo du profil professionnel, à lui : elle ne change pas celle du compte (Mon profil).
    photo: profil?.photo ?? '',
    pays: paysDepart,
    ville: villeDepart,
    telephone: chiffresDuNumero(compte.telephone),
    email: compte.identifiant.includes('@') ? compte.identifiant : '',
    metiers: profil?.metiers ?? [],
    filiere: profil?.filieres?.[0] ?? '',
    domaine: profil?.domaines[0] ?? '',
    experience: profil?.experience ?? '',
    disponibilite: profil?.disponibilite ?? '',
    contrats: [...(profil?.contrats ?? [])] as string[],
  }
  const { register, handleSubmit, watch, setValue, getValues, setError, formState } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: depart })
  const change = aChange(watch(), depart)
  const e = formState.errors
  const choix = { shouldDirty: true, shouldValidate: formState.isSubmitted }
  const paysChoisi = watch('pays')
  const villesDuPays = useVillesDuDecoupage(paysChoisi)
  // Une ville déjà enregistrée, absente du découpage, reste proposée.
  const optionsVilles = villeDepart && paysChoisi === paysDepart && !villesDuPays.some((x) => x.value === villeDepart) ? [{ value: villeDepart, label: villeDepart, groupe: '' }, ...villesDuPays] : villesDuPays
  // Un nouveau numéro attend son code : la saisie, et ce qu'il faut faire ensuite (rester ou continuer).
  const [aConfirmer, setAConfirmer] = useState<{ v: Partial<Valeurs>; continuer: boolean } | null>(null)

  /** Enregistre ce qui est saisi : le compte (nom, naissance, e-mail) et le profil professionnel. Renvoie faux si l'e-mail est pris. */
  const sauver = async (v: Partial<Valeurs>, telephoneVerifie = false) => {
    const email = v.email?.trim() ?? ''
    if (email && normaliserIdentifiant(email) !== normaliserIdentifiant(compte.identifiant) && comptes.some((c) => c.id !== compte.id && normaliserIdentifiant(c.identifiant) === normaliserIdentifiant(email))) {
      setError('email', { message: t('erreurs.emailPris') })
      return null
    }
    const prenom = v.prenom?.trim() || compte.prenom || prenomDeduit
    const nom = v.nom?.trim() || compte.nom || reste.join(' ')
    await data.update('comptes', compte.id, {
      prenom,
      nom,
      name: `${prenom} ${nom}`.trim(),
      naissance: v.naissance || undefined,
      ...(email && z.email().safeParse(email).success ? { identifiant: email } : {}),
      // Un nouveau numéro n'est enregistré qu'une fois confirmé par son code.
      ...(telephoneVerifie && v.telephone ? { telephone: formaterNumero(v.telephone), telephoneVerifie: true } : {}),
    })
    const experience = EXPERIENCES.find((x) => x === v.experience)
    const disponibilite = DISPONIBILITES.find((x) => x === v.disponibilite)
    return enregistrerProfil(compte.id, profil, {
      ...(v.metiers?.length ? { metiers: v.metiers } : {}),
      filieres: enTete(v.filiere ?? '', profil?.filieres),
      domaines: enTete(v.domaine ?? '', profil?.domaines),
      ...(experience ? { experience } : {}),
      ...(disponibilite ? { disponibilite } : {}),
      ...(v.contrats ? { contrats: CONTRATS.filter((c) => v.contrats?.includes(c)) } : {}),
      ...(v.photo !== undefined ? { photo: v.photo || undefined } : {}),
      pays: v.pays || undefined,
      ville: v.ville || undefined,
    })
  }

  /** Un nouveau numéro : libre (pas celui d'un autre compte) ? Il attend alors son code. Renvoie vrai si la suite attend le code. */
  const numeroAConfirmer = (v: Partial<Valeurs>, continuer: boolean) => {
    if (!v.telephone || chiffresDuNumero(v.telephone) === chiffresDuNumero(compte.telephone)) return false
    if (!numeroValide(v.telephone)) {
      setError('telephone', { message: t('erreurs.telephone') })
      return true
    }
    if (comptes.some((c) => c.id !== compte.id && chiffresDuNumero(c.telephone) === chiffresDuNumero(v.telephone ?? ''))) {
      setError('telephone', { message: t('erreurs.telephonePris') })
      return true
    }
    setAConfirmer({ v, continuer })
    return true
  }

  /** Après le code : enregistrer avec le nouveau numéro, puis continuer si c'était demandé. */
  const apresCode = async () => {
    if (!aConfirmer) return
    const { v, continuer: suite } = aConfirmer
    const fait = await sauver(v, true)
    setAConfirmer(null)
    if (!fait) return
    if (suite) void navigate({ href: ROUTES.profilPro('justificatifs'), ignoreBlocker: true })
    else toast.success(t('profil.brouillon'))
  }

  const brouillon = async () => {
    try {
      if (numeroAConfirmer(getValues(), false)) return
      const fait = await sauver(getValues())
      if (fait) toast.success(t('profil.brouillon'), fait.revalide ? { description: t('revalider') } : undefined)
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  const continuer = handleSubmit(
    async (v) => {
      try {
        if (numeroAConfirmer(v, true)) return
        const fait = await sauver(v)
        if (!fait) return
        if (fait.revalide) toast.info(t('revalider'))
        void navigate({ href: ROUTES.profilPro('justificatifs'), ignoreBlocker: true })
      } catch (err) {
        console.error(err)
        toast.error(tc('errors.save'))
      }
    },
    () => allerALErreur(),
  )

  return (
    <form noValidate onSubmit={(ev) => void continuer(ev)} className="flex flex-col gap-2 lg:gap-4">
      <EnTeteDossier etape={0} titre={t('profil.titre')} texte={t('profil.texte')}>
        <Encadre ton="succes" icone={CircleCheck}>
          <b>{t('profil.cv')}</b> {t('profil.cvSuite')}
        </Encadre>
      </EnTeteDossier>
      <Carte className="gap-4">
        <TitreCarte icone={UserRound}>{t('profil.personnelles')}</TitreCarte>
        <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
          <CadrePhoto photo={watch('photo') || undefined} onChange={(x) => setValue('photo', x, choix)} alt={t('profil.photoAlt', { nom: compte.name })} />
          <div className="grid min-w-0 flex-1 gap-3.5 lg:grid-cols-2">
            <Champ id="dossier-nom" label={t('profil.nom')} requis erreur={e.nom?.message}>
              <Input id="dossier-nom" autoComplete="family-name" placeholder={t('profil.nomPlaceholder')} aria-invalid={!!e.nom || undefined} {...register('nom')} />
            </Champ>
            <Champ id="dossier-prenom" label={t('profil.prenom')} requis erreur={e.prenom?.message}>
              <Input id="dossier-prenom" autoComplete="given-name" placeholder={t('profil.prenomPlaceholder')} aria-invalid={!!e.prenom || undefined} {...register('prenom')} />
            </Champ>
            <Champ id="dossier-naissance" label={t('profil.naissance')} facultatif>
              <Input id="dossier-naissance" type="date" {...register('naissance')} />
            </Champ>
            <Champ id="dossier-pays" label={t('profil.pays')} requis erreur={e.pays?.message}>
              <ListeDeroulante
                id="dossier-pays"
                valeur={watch('pays')}
                onChange={(v) => {
                  setValue('pays', v, choix)
                  setValue('ville', '', choix)
                }}
                placeholder={t('profil.paysPlaceholder')}
                invalide={!!e.pays}
                options={pays.map((p) => ({ value: p, label: p }))}
              />
            </Champ>
            <Champ id="dossier-ville" label={t('profil.ville')} requis erreur={e.ville?.message}>
              <ListeDeroulante
                id="dossier-ville"
                valeur={watch('ville')}
                onChange={(v) => setValue('ville', v, choix)}
                placeholder={t('profil.villePlaceholder')}
                invalide={!!e.ville}
                disabled={!paysChoisi}
                recherche={t('profil.villeRecherche')}
                options={optionsVilles}
              />
            </Champ>
            <Champ id="dossier-telephone" label={t('profil.telephone')} requis aide={t('profil.telephoneAide')} erreur={e.telephone?.message}>
              <ChampTelephone id="dossier-telephone" taille="md" autoComplete="tel" aria-invalid={!!e.telephone || undefined} {...register('telephone')} />
            </Champ>
            <Champ id="dossier-email" label={t('profil.email')} requis erreur={e.email?.message} className="lg:col-span-2">
              <Input id="dossier-email" type="email" autoComplete="email" placeholder={t('profil.emailPlaceholder')} aria-invalid={!!e.email || undefined} {...register('email')} />
            </Champ>
          </div>
        </div>
      </Carte>
      <Carte className="gap-4">
        <TitreCarte icone={BriefcaseBusiness}>{t('profil.projet')}</TitreCarte>
        <div className="grid gap-3.5 lg:grid-cols-2">
          <Champ id="dossier-metier" label={t('profil.metier')} requis aide={t('profil.metierAide')} erreur={e.metiers?.message}>
            <ListeEtiquettes id="dossier-metier" valeurs={watch('metiers')} onChange={(v) => setValue('metiers', v, choix)} placeholder={t('profil.metierPlaceholder')} invalide={!!e.metiers} />
          </Champ>
          <Champ id="dossier-filiere" label={t('profil.filiere')} requis erreur={e.filiere?.message}>
            <ListeDeroulante id="dossier-filiere" valeur={watch('filiere')} onChange={(v) => setValue('filiere', v, choix)} placeholder={t('profil.filierePlaceholder')} invalide={!!e.filiere} recherche={tc('formulaire.rechercherFiliere')} options={filieres.map((f) => ({ value: f.id, label: f.nom, motsCles: motsCles(f.id) }))} />
          </Champ>
          <Champ id="dossier-domaine" label={t('profil.domaine')} requis erreur={e.domaine?.message}>
            <ListeDeroulante recherche={tc('formulaire.rechercherDomaine')} id="dossier-domaine" valeur={watch('domaine')} onChange={(v) => setValue('domaine', v, choix)} placeholder={t('profil.domainePlaceholder')} invalide={!!e.domaine} options={domaines.map((d) => ({ value: d.id, label: d.nom }))} />
          </Champ>
          <Champ id="dossier-experience" label={t('profil.experience')} requis erreur={e.experience?.message}>
            <ListeDeroulante
              id="dossier-experience"
              valeur={watch('experience')}
              onChange={(v) => setValue('experience', v, choix)}
              placeholder={t('profil.experiencePlaceholder')}
              invalide={!!e.experience}
              options={EXPERIENCES.map((x) => ({ value: x, label: tc(`emploi.experiences.${x}`) }))}
            />
          </Champ>
          <Champ id="dossier-disponibilite" label={t('profil.disponibilite')} requis erreur={e.disponibilite?.message} className="lg:col-span-2">
            <ListeDeroulante
              id="dossier-disponibilite"
              valeur={watch('disponibilite')}
              onChange={(v) => setValue('disponibilite', v, choix)}
              placeholder={t('profil.disponibilitePlaceholder')}
              invalide={!!e.disponibilite}
              options={DISPONIBILITES.map((d) => ({ value: d, label: tc(`emploi.disponibilites.${d}`) }))}
            />
          </Champ>
          {/* Le type de projet : les mêmes choix que « Modifier mon profil » (Emploi, Stage, Contrat d'apprentissage). */}
          <fieldset id="dossier-contrats" className="flex flex-col gap-2 lg:col-span-2" aria-invalid={!!e.contrats || undefined}>
            <legend className="mb-2 text-sm font-bold text-foreground">
              {t('profil.types')} <span className="text-destructive">*</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {CONTRATS.map((c) => (
                <CaseACocher
                  key={c}
                  label={tc(`emploi.contrats.${c}`)}
                  className="rounded-md border border-border px-3 py-2.5 has-[[data-state=checked]]:border-success has-[[data-state=checked]]:bg-success-soft"
                  checked={watch('contrats').includes(c)}
                  onCheckedChange={(x) => setValue('contrats', x === true ? [...watch('contrats'), c] : watch('contrats').filter((y) => y !== c), choix)}
                />
              ))}
            </div>
            {e.contrats?.message && <p className="text-xs font-semibold text-destructive">{e.contrats.message}</p>}
          </fieldset>
        </div>
      </Carte>
      <PiedFormulaire modifie={change} className="lg:justify-between">
        <Button type="button" variant="outline" disabled={!change || formState.isSubmitting} onClick={() => void brouillon()}>
          {t('profil.enregistrerBrouillon')}
        </Button>
        <Button type="submit" loading={formState.isSubmitting}>
          {t('enregistrerContinuer')}
          <ArrowRight aria-hidden />
        </Button>
      </PiedFormulaire>
      <ConfirmerNumero telephone={aConfirmer?.v.telephone ? formaterNumero(aConfirmer.v.telephone) : undefined} onFermer={() => setAConfirmer(null)} onVerifie={apresCode} />
    </form>
  )
}
