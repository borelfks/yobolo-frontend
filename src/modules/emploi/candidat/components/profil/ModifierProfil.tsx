import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowRight, Briefcase, CircleCheck, GraduationCap, Globe, Info, MapPin, UserRound } from 'lucide-react'
import { data, useCollection } from '@/data'
import { useComptes, useDomainesActivite, useNomenclature, useRegions, useVillesDuDecoupage } from '@/data/hooks'
import { ConfirmerNumero } from '@/modules/compte/auth/components/ConfirmerNumero'
import { enregistrerProfil } from '@/modules/emploi/candidat/candidatProfil'
import { ElementParcours, LigneParcours, RubriqueProfil } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { FenetreExperience } from '@/modules/emploi/candidat/components/profil/FenetreExperience'
import { FenetreFormation } from '@/modules/emploi/candidat/components/profil/FenetreFormation'
import { EnTeteDossier } from '@/modules/emploi/candidat/components/dossier/EnTeteDossier'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { CadrePhoto } from '@/shared/blocs/CadrePhoto'
import { CaseACocher, Champ, ChampTelephone, Encadre, ListeDeroulante, ListeEtiquettes, ListeMultiple, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useMotsClesFilieres } from '@/shared/hooks/useMotsClesFilieres'
import { Button } from '@/shared/shadcn/button'
import { Checkbox } from '@/shared/shadcn/checkbox'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Compte, DiplomePro, ExperiencePro, ProfilPro } from '@/shared/types'
import { CONTRATS, DISPONIBILITES, EXPERIENCES } from '@/shared/utils/emploi'
import { allerALErreur } from '@/shared/utils/erreurs'
import { aChange } from '@/shared/utils/modifications'
import { normaliserIdentifiant } from '@/shared/utils/motDePasse'
import { actifsDansLOrdre } from '@/shared/utils/referentiels'
import { ROUTES } from '@/shared/utils/routes'
import { chiffresDuNumero, formaterNumero, numeroValide } from '@/shared/utils/telephone'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

/** Les langues proposées dans le profil professionnel : le français et l'anglais. */
const LANGUES_PROFIL = ['Français', 'Anglais']

/** Une valeur choisie en tête de liste, les autres gardées derrière (un profil peut avoir plusieurs domaines, filières). */
const enTete = (v: string, liste: string[] = []) => (v ? [v, ...liste.slice(1).filter((x) => x !== v)] : liste)

/**
 * « Modifier mon profil » du profil professionnel (document du client, écran
 * 2.1, 2026-12-28) : les informations personnelles dans la forme de l'étape
 * 1 du dossier (la photo du profil professionnel à gauche ; prénom, nom,
 * naissance, téléphone, e-mail : celles du compte), la localisation
 * du candidat (pays, région, ville), le projet professionnel (les mêmes
 * champs obligatoires que l'étape 1 : métiers, filière, domaine, type de
 * projet, expérience, disponibilité ; puis compétences et présentation,
 * lues sur le profil public), la mobilité (zone CEMAC, villes) et les
 * langues ; des rubriques pleine largeur, dans l'ordre de l'écran, les
 * libellés au-dessus des champs (demande du 2026-12-28 : « très mal organisés ») ;
 * sur téléphone, des rubriques qui se déplient. Un nouveau numéro
 * est confirmé par un code ; un changement de métier remet un profil validé en vérification.
 * `creation` : le même formulaire sert d'étape 1 du dossier (« Créer mon profil
 * candidat », demande du 2026-12-28 : « à la création, les champs se présentent
 * comme lors de la modification ») : les étapes en haut, « Enregistrer le
 * brouillon » et « Enregistrer et continuer » (vers les justificatifs) en bas.
 */
export function ModifierProfil({ compte, profil, creation = false }: { compte: Compte; profil?: ProfilPro; creation?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.modifier' })
  const { t: td } = useTranslation('candidat', { keyPrefix: 'dossier' })
  const { t: tp } = useTranslation('candidat', { keyPrefix: 'profilPro' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const comptes = useComptes()
  const regions = useRegions()
  const tousDomaines = useCollection('domainesExpertise')
  const actifs = useDomainesActivite()
  const domaines = [...actifs, ...tousDomaines.filter((d) => profil?.domaines.includes(d.id) && !actifs.some((a) => a.id === d.id))]
 const motsDomaine = useMotsClesDomaines()
  const nomenclature = useNomenclature()
  const motsCles = useMotsClesFilieres()
  const filieres = [...actifsDansLOrdre(nomenclature), ...nomenclature.filter((e) => profil?.filieres?.includes(e.id) && !actifsDansLOrdre(nomenclature).includes(e))].filter((e) => e.niveau === 'filiere')
  const listePays = [...new Set(regions.map((r) => r.pays).filter((p): p is string => !!p))]
  const toutesVilles = useVillesDuDecoupage()
  const paysDuCompte = regions.find((r) => r.id === compte.region || r.nom === compte.region)?.pays

  // Un ancien compte n'a que « name » : le prénom et le nom s'en déduisent.
  const [prenomDeduit = '', ...reste] = compte.name.split(' ')
  const villeDepart = profil?.ville ?? compte.ville ?? ''
  const depart = {
    // La photo du profil professionnel, à lui : elle ne change pas celle du compte (Mon profil).
    photo: profil?.photo ?? '',
    prenom: compte.prenom ?? prenomDeduit,
    nom: compte.nom ?? reste.join(' '),
    naissance: compte.naissance ?? '',
    telephone: chiffresDuNumero(compte.telephone),
    whatsapp: compte.whatsapp ?? false,
    email: compte.identifiant.includes('@') ? compte.identifiant : '',
    pays: profil?.pays ?? paysDuCompte ?? (listePays.length === 1 ? listePays[0] : ''),
    // La région de la ville du profil (le profil ne garde que le pays et la ville).
    region: toutesVilles.find((v) => v.value === villeDepart)?.groupe ?? '',
    ville: villeDepart,
    metiers: profil?.metiers ?? [],
    filiere: profil?.filieres?.[0] ?? '',
    domaine: profil?.domaines[0] ?? '',
    contrats: [...(profil?.contrats ?? [])] as string[],
    experience: profil?.experience ?? '',
    disponibilite: profil?.disponibilite ?? '',
    competences: profil?.competences ?? [],
    apropos: profil?.apropos ?? '',
    cemac: profil?.mobiliteCemac ?? false,
    villes: profil?.villes ?? [],
    langues: (profil?.langues ?? []).map((l) => l.langue),
    // Le parcours : en attente jusqu'à « Enregistrer », comme le reste du formulaire.
    diplomes: profil?.diplomes ?? [],
    experiences: profil?.experiences ?? [],
  }
  type Valeurs = typeof depart
  const schema = useMemo(
    () =>
      z.object({
        photo: z.string(),
        prenom: z.string().trim().min(1, t('erreurs.prenom')),
        nom: z.string().trim().min(1, t('erreurs.nom')),
        naissance: z.string(),
        telephone: z.string().refine(numeroValide, t('erreurs.telephone')),
        whatsapp: z.boolean(),
        email: z.string().trim().min(1, t('erreurs.emailRequis')).refine((v) => z.email().safeParse(v).success, t('erreurs.email')),
        pays: z.string().min(1, t('erreurs.pays')),
        region: z.string().min(1, t('erreurs.region')),
        ville: z.string().min(1, t('erreurs.ville')),
        metiers: z.array(z.string()).min(1, t('erreurs.metiers')),
        filiere: z.string().min(1, t('erreurs.filiere')),
        domaine: z.string().min(1, t('erreurs.domaine')),
        contrats: z.array(z.string()).min(1, t('erreurs.contrats')),
        experience: z.string().min(1, t('erreurs.experience')),
        disponibilite: z.string().min(1, t('erreurs.disponibilite')),
        competences: z.array(z.string()),
        apropos: z.string().trim().min(20, t('erreurs.apropos')),
        cemac: z.boolean(),
        villes: z.array(z.string()),
        langues: z.array(z.string()),
        diplomes: z.array(z.custom<DiplomePro>()),
        experiences: z.array(z.custom<ExperiencePro>()),
      }),
    [t],
  )
  const { register, handleSubmit, watch, setValue, setError, formState, reset, getValues } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: depart })
  const modifie = aChange(watch(), depart)
  const e = formState.errors
  const choix = { shouldDirty: true, shouldValidate: formState.isSubmitted }
  const pays = watch('pays')
  const region = watch('region')
  const villesDeLaRegion = toutesVilles.filter((v) => v.groupe === region)
  // Une ville déjà enregistrée, absente du découpage, reste proposée.
  const optionsVilles = villeDepart && !toutesVilles.some((v) => v.value === villeDepart) ? [{ value: villeDepart, label: villeDepart }, ...villesDeLaRegion] : villesDeLaRegion
  const [aConfirmer, setAConfirmer] = useState<Valeurs | null>(null)
  // Les fenêtres du parcours : ajouter (vide) ou modifier (l'élément) une formation, une expérience.
  const [formation, setFormation] = useState<{ diplome?: DiplomePro } | null>(null)
  const [experience, setExperience] = useState<{ experience?: ExperiencePro } | null>(null)

  /** Enregistre l'identité et le contact (le compte, comme l'étape 1 du dossier), puis le profil professionnel. */
  const sauver = async (v: Valeurs, telephoneVerifie = false) => {
    // Un brouillon peut être incomplet : ce qui manque garde la valeur du compte.
    const prenom = v.prenom.trim() || compte.prenom || prenomDeduit
    const nom = v.nom.trim() || compte.nom || reste.join(' ')
    await data.update('comptes', compte.id, {
      prenom,
      nom,
      name: `${prenom} ${nom}`,
      naissance: v.naissance || undefined,
      whatsapp: v.whatsapp,
      ...(z.email().safeParse(v.email.trim()).success ? { identifiant: v.email.trim() } : {}),
      // Un nouveau numéro n'est enregistré qu'une fois confirmé par son code.
      ...(telephoneVerifie ? { telephone: formaterNumero(v.telephone), telephoneVerifie: true } : {}),
    })
    const anciennes = profil?.langues ?? []
    return enregistrerProfil(compte.id, profil, {
      photo: v.photo || undefined,
      metiers: v.metiers,
      filieres: enTete(v.filiere, profil?.filieres),
      domaines: enTete(v.domaine, profil?.domaines),
      contrats: CONTRATS.filter((c) => v.contrats.includes(c)),
      experience: EXPERIENCES.find((x) => x === v.experience),
      disponibilite: DISPONIBILITES.find((x) => x === v.disponibilite) ?? profil?.disponibilite ?? 'immediate',
      competences: v.competences,
      apropos: v.apropos.trim(),
      pays: v.pays,
      ville: v.ville,
      mobiliteCemac: v.cemac,
      villes: v.villes,
      diplomes: v.diplomes,
      experiences: v.experiences,
      // Une langue gardée garde son niveau ; une nouvelle est « courant ».
      langues: v.langues.map((l) => anciennes.find((x) => x.langue === l) ?? { langue: l, niveau: 'courant' }),
    })
  }

  const apres = (revalide: boolean) => {
    // À la création (étape 1 du dossier) : les justificatifs ; sinon, l'aperçu du profil.
    if (creation) return void navigate({ href: ROUTES.profilPro('justificatifs'), ignoreBlocker: true })
    toast.success(t('enregistre'), revalide ? { description: t('revalider') } : undefined)
    void navigate({ href: ROUTES.profilPro(), ignoreBlocker: true })
  }

  /** « Enregistrer le brouillon » (création) : ce qui est saisi, sans rien exiger ; un nouveau numéro attend son code. */
  const brouillon = async () => {
    const v = getValues()
    if (chiffresDuNumero(v.telephone) !== chiffresDuNumero(compte.telephone) && numeroValide(v.telephone)) return setAConfirmer(v)
    try {
      await sauver(v)
      toast.success(td('profil.brouillon'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  const enregistrer = handleSubmit(
    async (v) => {
      const autres = comptes.filter((c) => c.id !== compte.id)
      if (autres.some((c) => normaliserIdentifiant(c.identifiant) === normaliserIdentifiant(v.email.trim()))) return setError('email', { message: t('erreurs.emailPris') })
      if (chiffresDuNumero(v.telephone) !== chiffresDuNumero(compte.telephone)) {
        if (autres.some((c) => chiffresDuNumero(c.telephone) === chiffresDuNumero(v.telephone))) return setError('telephone', { message: t('erreurs.telephonePris') })
        // Un nouveau numéro : le code envoyé dessus le confirme avant l'enregistrement.
        return setAConfirmer(v)
      }
      try {
        const { revalide } = await sauver(v)
        apres(revalide)
      } catch (err) {
        console.error(err)
        toast.error(tc('errors.save'))
      }
    },
    () => allerALErreur(),
  )

  const basculer = (cle: 'contrats' | 'langues', valeur: string, oui: boolean) => setValue(cle, oui ? [...watch(cle), valeur] : watch(cle).filter((x) => x !== valeur), choix)

  return (
    <form noValidate onSubmit={(ev) => void enregistrer(ev)} className="flex flex-col gap-2 lg:gap-4">
      {creation ? (
        // La création : l'étape 1 du dossier, avec ses trois étapes en haut.
        <EnTeteDossier etape={0} titre={td('profil.titre')} texte={td('profil.texte')}>
          <Encadre ton="succes" icone={CircleCheck}>
            <b>{td('profil.cv')}</b> {td('profil.cvSuite')}
          </Encadre>
        </EnTeteDossier>
      ) : (
        <CarteCompte>
          <EnTeteCompte titre={t('titre')} texte={t('texte')} />
        </CarteCompte>
      )}

      <RubriqueProfil icone={UserRound} titre={t('personnelles')} ouverte forcee={!!(e.prenom || e.nom || e.telephone || e.email)}>
        {/* La photo du profil professionnel à gauche ; l'identité sur une ligne, le contact sur la suivante. */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
          <CadrePhoto taille={120} photo={watch('photo') || undefined} onChange={(x) => setValue('photo', x, choix)} alt={t('photoAlt', { nom: compte.name })} />
          <div className="flex min-w-0 flex-1 flex-col gap-3.5">
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <Champ id="mp-prenom" label={t('prenom')} requis erreur={e.prenom?.message}>
            <Input id="mp-prenom" autoComplete="given-name" aria-invalid={!!e.prenom || undefined} {...register('prenom')} />
          </Champ>
              <Champ id="mp-nom" label={t('nom')} requis erreur={e.nom?.message}>
            <Input id="mp-nom" autoComplete="family-name" aria-invalid={!!e.nom || undefined} {...register('nom')} />
          </Champ>
              <Champ id="mp-naissance" label={t('naissance')} facultatif>
            <Input id="mp-naissance" type="date" {...register('naissance')} />
          </Champ>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Champ id="mp-telephone" label={t('telephone')} requis aide={t('telephoneAide')} erreur={e.telephone?.message}>
            <ChampTelephone id="mp-telephone" taille="md" autoComplete="tel" aria-invalid={!!e.telephone || undefined} {...register('telephone')} />
            <CaseACocher label={tc('formulaire.whatsapp')} checked={watch('whatsapp')} onCheckedChange={(x) => setValue('whatsapp', x === true, { shouldDirty: true })} className="mt-1 text-meta" />
          </Champ>
              <Champ id="mp-email" label={t('email')} requis erreur={e.email?.message}>
            <Input id="mp-email" type="email" autoComplete="email" aria-invalid={!!e.email || undefined} {...register('email')} />
          </Champ>
            </div>
          </div>
        </div>
      </RubriqueProfil>

      <RubriqueProfil icone={MapPin} titre={t('localisationMobilite')} forcee={!!(e.pays || e.region || e.ville)}>
        <div className="grid gap-3.5 sm:grid-cols-3">
          <Champ id="mp-pays" label={t('pays')} requis erreur={e.pays?.message}>
            <ListeDeroulante
              id="mp-pays"
              valeur={pays}
              onChange={(v) => {
                setValue('pays', v, choix)
                setValue('region', '', choix)
                setValue('ville', '', choix)
              }}
              placeholder={t('choisir')}
              invalide={!!e.pays}
              options={listePays.map((p) => ({ value: p, label: p }))}
            />
          </Champ>
          <Champ id="mp-region" label={t('region')} requis erreur={e.region?.message}>
            <ListeDeroulante
              id="mp-region"
              valeur={region}
              onChange={(v) => {
                setValue('region', v, choix)
                setValue('ville', '', choix)
              }}
              placeholder={t('choisir')}
              invalide={!!e.region}
              disabled={!pays}
              options={regions.filter((r) => r.pays === pays).map((r) => ({ value: r.nom, label: r.nom }))}
            />
          </Champ>
          <Champ id="mp-ville" label={t('ville')} requis erreur={e.ville?.message}>
            <ListeDeroulante id="mp-ville" valeur={watch('ville')} onChange={(v) => setValue('ville', v, choix)} placeholder={t('choisir')} invalide={!!e.ville} disabled={!region} recherche={t('villeRecherche')} options={optionsVilles} />
          </Champ>
        </div>
        {/* La mobilité, dite clairement : la question, les villes souhaitées, puis la zone CEMAC avec ses pays écrits. */}
        <div className="flex flex-col gap-3.5 border-t border-border pt-4">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-base font-bold text-foreground">{t('mobilite')}</h3>
            <p className="text-sm text-foreground-soft">{t('mobiliteQuestion')}</p>
          </div>
          <Champ id="mp-villes" label={t('villes')} facultatif aide={t('villesAide')}>
            <ListeMultiple id="mp-villes" valeurs={watch('villes')} onChange={(v) => setValue('villes', v, choix)} placeholder={t('villesPlaceholder')} recherche={t('villeRecherche')} options={toutesVilles.map((v) => ({ value: v.value, label: v.label }))} />
          </Champ>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3.5 has-[[data-state=checked]]:border-success has-[[data-state=checked]]:bg-success-soft">
            <Checkbox className="mt-0.5" checked={watch('cemac')} onCheckedChange={(v) => setValue('cemac', v === true, choix)} />
            <span className="flex flex-col gap-0.5">
              <b className="text-sm text-foreground">{t('cemacLong')}</b>
              <span className="text-sm text-foreground-soft">{t('cemacPays')}</span>
            </span>
          </label>
        </div>
      </RubriqueProfil>

      <RubriqueProfil icone={GraduationCap} titre={t('projet')} forcee={!!(e.metiers || e.filiere || e.domaine || e.contrats || e.experience || e.disponibilite || e.apropos)}>
        <Champ id="mp-metier" label={t('metier')} requis aide={t('metierAide')} erreur={e.metiers?.message}>
          <ListeEtiquettes id="mp-metier" valeurs={watch('metiers')} onChange={(v) => setValue('metiers', v, choix)} placeholder={t('metierPlaceholder')} invalide={!!e.metiers} />
        </Champ>
        <fieldset id="mp-contrats" className="flex flex-col gap-2" aria-invalid={!!e.contrats || undefined}>
          <legend className="mb-2 text-sm font-bold text-foreground">
            {t('types')} <span className="text-destructive">*</span>
          </legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {CONTRATS.map((c) => (
              <CaseACocher
                key={c}
                label={tc(`emploi.contrats.${c}`)}
                className="rounded-md border border-border px-3.5 py-3 has-[[data-state=checked]]:border-success has-[[data-state=checked]]:bg-success-soft"
                checked={watch('contrats').includes(c)}
                onCheckedChange={(x) => basculer('contrats', c, x === true)}
              />
            ))}
          </div>
          {e.contrats?.message && <p className="text-xs font-semibold text-destructive">{e.contrats.message}</p>}
        </fieldset>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Champ id="mp-filiere" label={t('filiere')} requis erreur={e.filiere?.message}>
            <ListeDeroulante id="mp-filiere" valeur={watch('filiere')} onChange={(v) => setValue('filiere', v, choix)} placeholder={t('filierePlaceholder')} invalide={!!e.filiere} recherche={tc('formulaire.rechercherFiliere')} options={filieres.map((f) => ({ value: f.id, label: f.nom, motsCles: motsCles(f.id) }))} />
          </Champ>
          <Champ id="mp-domaine" label={t('domaine')} requis erreur={e.domaine?.message}>
            <ListeDeroulante id="mp-domaine" valeur={watch('domaine')} onChange={(v) => setValue('domaine', v, choix)} placeholder={t('domainePlaceholder')} invalide={!!e.domaine} recherche={tc('formulaire.rechercherDomaine')} options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))} />
          </Champ>
          <Champ id="mp-experience" label={t('experience')} requis erreur={e.experience?.message}>
            <ListeDeroulante id="mp-experience" valeur={watch('experience')} onChange={(v) => setValue('experience', v, choix)} placeholder={t('choisir')} invalide={!!e.experience} options={EXPERIENCES.map((x) => ({ value: x, label: tc(`emploi.experiences.${x}`) }))} />
          </Champ>
          <Champ id="mp-disponibilite" label={t('disponibilite')} requis erreur={e.disponibilite?.message}>
            <ListeDeroulante id="mp-disponibilite" valeur={watch('disponibilite')} onChange={(v) => setValue('disponibilite', v, choix)} placeholder={t('choisir')} invalide={!!e.disponibilite} options={DISPONIBILITES.map((d) => ({ value: d, label: tc(`emploi.disponibilites.${d}`) }))} />
          </Champ>
        </div>
        <Champ id="mp-apropos" label={t('apropos')} requis aide={t('aproposAide')} erreur={e.apropos?.message}>
          <Textarea id="mp-apropos" rows={3} maxLength={600} placeholder={t('aproposPlaceholder')} aria-invalid={!!e.apropos || undefined} {...register('apropos')} />
        </Champ>
      </RubriqueProfil>

      <RubriqueProfil icone={Briefcase} titre={tp('parcours')}>
        <LigneParcours libelle={tp('libelleFormation')} icone={GraduationCap} ajouter={tp('ajouterFormation')} onAjouter={() => setFormation({})}>
          {watch('diplomes').map((d) => (
            <ElementParcours key={d.id} titre={d.intitule} detail={[d.etablissement, d.annee].filter(Boolean).join(' · ')} onModifier={() => setFormation({ diplome: d })} libelle={tp('modifierElement', { nom: d.intitule })} />
          ))}
        </LigneParcours>
        <LigneParcours libelle={tp('libelleExperience')} icone={Briefcase} ajouter={tp('ajouterExperience')} onAjouter={() => setExperience({})}>
          {watch('experiences').map((x) => (
            <ElementParcours key={x.id} titre={x.poste} detail={[x.entreprise, x.ville].filter(Boolean).join(' · ')} onModifier={() => setExperience({ experience: x })} libelle={tp('modifierElement', { nom: x.poste })} />
          ))}
        </LigneParcours>
      </RubriqueProfil>

      <RubriqueProfil icone={Globe} titre={t('competencesLangues')}>
        <Champ id="mp-competences" label={t('competences')} facultatif aide={t('competencesAide')}>
          <ListeEtiquettes id="mp-competences" valeurs={watch('competences')} onChange={(v) => setValue('competences', v, choix)} placeholder={t('competencesPlaceholder')} />
        </Champ>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-bold text-foreground">{t('langues')}</legend>
          {/* Le français et l'anglais seulement (demande du 2026-12-28) ; une autre langue déjà choisie reste enregistrée. */}
        <div className="flex flex-wrap gap-x-10 gap-y-3">
          {LANGUES_PROFIL.map((l) => (
            <CaseACocher key={l} label={l} checked={watch('langues').includes(l)} onCheckedChange={(x) => basculer('langues', l, x === true)} />
          ))}
        </div>
        </fieldset>
      </RubriqueProfil>

      {!creation && (
        <Encadre ton="info" icone={Info} className="mx-4 lg:hidden">
          {t('note')}
        </Encadre>
      )}
      {creation ? (
        <PiedFormulaire modifie={modifie} className="lg:justify-between">
          <Button type="button" variant="outline" disabled={!modifie || formState.isSubmitting} onClick={() => void brouillon()}>
            {td('profil.enregistrerBrouillon')}
          </Button>
          <Button type="submit" loading={formState.isSubmitting}>
            {td('enregistrerContinuer')}
            <ArrowRight aria-hidden />
          </Button>
        </PiedFormulaire>
      ) : (
      <PiedFormulaire
        modifie={modifie}
        debut={
          <Encadre ton="info" icone={Info} className="max-lg:hidden">
            {t('note')}
          </Encadre>
        }
      >
        <Button
          type="button"
          variant="outline"
          disabled={!modifie || formState.isSubmitting}
          onClick={() => {
            reset(depart)
            void navigate({ href: ROUTES.profilPro(), ignoreBlocker: true })
          }}
        >
          {t('annuler')}
        </Button>
        <Button type="submit" loading={formState.isSubmitting} disabled={!modifie}>
          {t('enregistrer')}
        </Button>
      </PiedFormulaire>
      )}
      {formation && (
        <FenetreFormation
          ouverte
          diplome={formation.diplome}
          onFermer={() => setFormation(null)}
          onEnregistrer={async (d) => setValue('diplomes', formation.diplome ? watch('diplomes').map((x) => (x.id === d.id ? d : x)) : [...watch('diplomes'), d], { shouldDirty: true })}
          onRetirer={async (id) => setValue('diplomes', watch('diplomes').filter((x) => x.id !== id), { shouldDirty: true })}
        />
      )}
      {experience && (
        <FenetreExperience
          ouverte
          experience={experience.experience}
          onFermer={() => setExperience(null)}
          onEnregistrer={async (x) => setValue('experiences', experience.experience ? watch('experiences').map((y) => (y.id === x.id ? x : y)) : [x, ...watch('experiences')], { shouldDirty: true })}
          onRetirer={async (id) => setValue('experiences', watch('experiences').filter((y) => y.id !== id), { shouldDirty: true })}
        />
      )}
      <ConfirmerNumero
        telephone={aConfirmer ? formaterNumero(aConfirmer.telephone) : undefined}
        onFermer={() => setAConfirmer(null)}
        onVerifie={async () => {
          if (!aConfirmer) return
          try {
            const { revalide } = await sauver(aConfirmer, true)
            setAConfirmer(null)
            apres(revalide)
          } catch (err) {
            console.error(err)
            toast.error(tc('errors.save'))
          }
        }}
      />
    </form>
  )
}
