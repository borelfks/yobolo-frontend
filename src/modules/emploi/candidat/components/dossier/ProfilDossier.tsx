import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowRight, BriefcaseBusiness, CircleCheck, UserRound } from 'lucide-react'
import { data, useCollection } from '@/data'
import { useComptes, useDomainesActivite, useNomenclature, useRegions, useVilles } from '@/data/hooks'
import { PhotoDuCompte } from '@/modules/compte/mon-espace/components/PhotoDuCompte'
import { enregistrerProfil } from '@/modules/emploi/candidat/candidatProfil'
import { EnTeteDossier } from '@/modules/emploi/candidat/components/dossier/EnTeteDossier'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Champ, ChampTelephone, Encadre, ListeDeroulante, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import type { Compte, ProfilPro } from '@/shared/types'
import { allerALErreur } from '@/shared/utils/erreurs'
import { DISPONIBILITES, EXPERIENCES } from '@/shared/utils/emploi'
import { aChange } from '@/shared/utils/modifications'
import { normaliserIdentifiant } from '@/shared/utils/motDePasse'
import { actifsDansLOrdre } from '@/shared/utils/referentiels'
import { ROUTES } from '@/shared/utils/routes'
import { chiffresDuNumero } from '@/shared/utils/telephone'

/** Une valeur choisie en tête de liste, les autres gardées derrière (un profil peut avoir plusieurs métiers, domaines, filières). */
const enTete = (v: string, liste: string[] = []) => (v ? [v, ...liste.slice(1).filter((x) => x !== v)] : liste)

/**
 * « Créer mon profil candidat », étape 1 du dossier (image du client,
 * 2026-12-28) : les informations personnelles (photo, nom, prénom, date de
 * naissance, pays, ville, téléphone, e-mail : celles du compte) et le projet
 * professionnel (métier recherché, filière, domaine, niveau d'expérience,
 * disponibilité : le profil professionnel). « Enregistrer le brouillon » garde
 * la saisie ; « Enregistrer et continuer » la vérifie et mène aux justificatifs.
 * Le téléphone, confirmé par un code, se change dans « Mon profil ».
 */
export function ProfilDossier({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const comptes = useComptes()
  const regions = useRegions()
  const villes = useVilles()
  // Les choix actifs, et ceux du profil désactivés depuis (ils restent choisis).
  const tousDomaines = useCollection('domainesExpertise')
  const actifs = useDomainesActivite()
  const domaines = [...actifs, ...tousDomaines.filter((d) => profil?.domaines.includes(d.id) && !actifs.some((a) => a.id === d.id))]
  const nomenclature = useNomenclature()
  const filieres = [...actifsDansLOrdre(nomenclature), ...nomenclature.filter((e) => profil?.filieres?.includes(e.id) && !actifsDansLOrdre(nomenclature).includes(e))].filter((e) => e.niveau === 'filiere')
  const pays = [...new Set(regions.map((r) => r.pays).filter((p): p is string => !!p))]
  const paysDuCompte = regions.find((r) => r.id === compte.region || r.nom === compte.region)?.pays

  const schema = useMemo(
    () =>
      z.object({
        nom: z.string().trim().min(1, t('erreurs.nom')),
        prenom: z.string().trim().min(1, t('erreurs.prenom')),
        naissance: z.string(),
        pays: z.string().min(1, t('erreurs.pays')),
        ville: z.string().min(1, t('erreurs.ville')),
        email: z.string().trim().min(1, t('erreurs.email')).refine((v) => z.email().safeParse(v).success, t('erreurs.emailInvalide')),
        metier: z.string().trim().min(1, t('erreurs.metier')),
        filiere: z.string().min(1, t('erreurs.filiere')),
        domaine: z.string().min(1, t('erreurs.domaine')),
        experience: z.string().min(1, t('erreurs.experience')),
        disponibilite: z.string().min(1, t('erreurs.disponibilite')),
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
    pays: paysDepart,
    ville: villeDepart,
    email: compte.identifiant.includes('@') ? compte.identifiant : '',
    metier: profil?.metiers[0] ?? '',
    filiere: profil?.filieres?.[0] ?? '',
    domaine: profil?.domaines[0] ?? '',
    experience: profil?.experience ?? '',
    disponibilite: profil?.disponibilite ?? '',
  }
  const { register, handleSubmit, watch, setValue, getValues, setError, formState } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: depart })
  const change = aChange(watch(), depart)
  const e = formState.errors
  const choix = { shouldDirty: true, shouldValidate: formState.isSubmitted }
  const paysChoisi = watch('pays')
  const villesDuPays = villes.filter((v) => regions.find((r) => r.nom === v.region || r.id === v.region)?.pays === paysChoisi)
  // Une ville du compte absente de la liste reste proposée.
  const optionsVilles = [...villesDuPays.map((v) => v.nom), ...(villeDepart && paysChoisi === paysDepart && !villesDuPays.some((v) => v.nom === villeDepart) ? [villeDepart] : [])]

  /** Enregistre ce qui est saisi : le compte (nom, naissance, e-mail) et le profil professionnel. Renvoie faux si l'e-mail est pris. */
  const sauver = async (v: Partial<Valeurs>) => {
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
    })
    const experience = EXPERIENCES.find((x) => x === v.experience)
    const disponibilite = DISPONIBILITES.find((x) => x === v.disponibilite)
    return enregistrerProfil(compte.id, profil, {
      metiers: enTete(v.metier?.trim() ?? '', profil?.metiers),
      filieres: enTete(v.filiere ?? '', profil?.filieres),
      domaines: enTete(v.domaine ?? '', profil?.domaines),
      ...(experience ? { experience } : {}),
      ...(disponibilite ? { disponibilite } : {}),
      pays: v.pays || undefined,
      ville: v.ville || undefined,
    })
  }

  const brouillon = async () => {
    try {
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
        const fait = await sauver(v)
        if (!fait) return
        if (fait.revalide) toast.info(t('revalider'))
        void navigate({ href: ROUTES.dossierCandidat('justificatifs'), ignoreBlocker: true })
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
          <PhotoDuCompte compte={compte} size={140} variante="cadre" />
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
                options={optionsVilles.map((v) => ({ value: v, label: v }))}
              />
            </Champ>
            <Champ id="dossier-telephone" label={t('profil.telephone')} requis aide={t('profil.telephoneAide')}>
              <ChampTelephone id="dossier-telephone" taille="md" value={chiffresDuNumero(compte.telephone)} disabled readOnly />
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
          <Champ id="dossier-metier" label={t('profil.metier')} requis erreur={e.metier?.message}>
            <Input id="dossier-metier" placeholder={t('profil.metierPlaceholder')} maxLength={80} aria-invalid={!!e.metier || undefined} {...register('metier')} />
          </Champ>
          <Champ id="dossier-filiere" label={t('profil.filiere')} requis erreur={e.filiere?.message}>
            <ListeDeroulante id="dossier-filiere" valeur={watch('filiere')} onChange={(v) => setValue('filiere', v, choix)} placeholder={t('profil.filierePlaceholder')} invalide={!!e.filiere} options={filieres.map((f) => ({ value: f.id, label: f.nom }))} />
          </Champ>
          <Champ id="dossier-domaine" label={t('profil.domaine')} requis erreur={e.domaine?.message}>
            <ListeDeroulante id="dossier-domaine" valeur={watch('domaine')} onChange={(v) => setValue('domaine', v, choix)} placeholder={t('profil.domainePlaceholder')} invalide={!!e.domaine} options={domaines.map((d) => ({ value: d.id, label: d.nom }))} />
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
    </form>
  )
}
