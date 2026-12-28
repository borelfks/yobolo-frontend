import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Bus, BriefcaseBusiness, Globe, Info, MapPin, UserRound } from 'lucide-react'
import { data, useCollection } from '@/data'
import { useComptes, useDecoupage, useDomainesActivite, useLanguesEmploi, useNomenclature, useRegions, useVillesDuDecoupage } from '@/data/hooks'
import { ConfirmerNumero } from '@/modules/compte/auth/components/ConfirmerNumero'
import { enregistrerProfil } from '@/modules/emploi/candidat/candidatProfil'
import { PhotoProfil } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { CaseACocher, Champ, ChampTelephone, Encadre, ListeDeroulante, ListeEtiquettes, ListeMultiple, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useMotsClesFilieres } from '@/shared/hooks/useMotsClesFilieres'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { Compte, ProfilPro } from '@/shared/types'
import { champCivilite, type CiviliteSaisie } from '@/shared/utils/civilite'
import { CONTRATS, DISPONIBILITES, EXPERIENCES } from '@/shared/utils/emploi'
import { allerALErreur } from '@/shared/utils/erreurs'
import { aChange } from '@/shared/utils/modifications'
import { normaliserIdentifiant } from '@/shared/utils/motDePasse'
import { CIVILITES, NATIONALITES } from '@/shared/utils/personne'
import { actifsDansLOrdre } from '@/shared/utils/referentiels'
import { ROUTES } from '@/shared/utils/routes'
import { chiffresDuNumero, formaterNumero, numeroValide } from '@/shared/utils/telephone'

/** Une valeur choisie en tête de liste, les autres gardées derrière (un profil peut avoir plusieurs domaines, filières). */
const enTete = (v: string, liste: string[] = []) => (v ? [v, ...liste.slice(1).filter((x) => x !== v)] : liste)

/**
 * « Modifier mon profil » (document du client, écran 2.1, 2026-12-28) : la
 * photo (enregistrée tout de suite), puis un seul formulaire, Mon profil et
 * le profil professionnel réunis : informations personnelles (civilité,
 * prénom, nom, naissance, nationalité, téléphone et WhatsApp, e-mail),
 * localisation (pays, région, ville), projet professionnel (métiers, filière,
 * domaine, types d'offre, expérience, disponibilité, compétences,
 * présentation), mobilité (CEMAC, villes) et langues. Le projet n'est exigé
 * qu'une fois commencé (ou le dossier envoyé) : une personne qui ne cherche
 * pas d'emploi change son numéro sans le remplir. Un nouveau numéro est
 * confirmé par un code ; un changement de métier remet un profil validé en vérification.
 */
export function ModifierProfil({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil.modifier' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const comptes = useComptes()
  const regions = useRegions()
  const { departements, arrondissements } = useDecoupage()
  const tousDomaines = useCollection('domainesExpertise')
  const actifs = useDomainesActivite()
  const domaines = [...actifs, ...tousDomaines.filter((d) => profil?.domaines.includes(d.id) && !actifs.some((a) => a.id === d.id))]
  const nomenclature = useNomenclature()
  const motsCles = useMotsClesFilieres()
  const filieres = [...actifsDansLOrdre(nomenclature), ...nomenclature.filter((e) => profil?.filieres?.includes(e.id) && !actifsDansLOrdre(nomenclature).includes(e))].filter((e) => e.niveau === 'filiere')
  const langues = useLanguesEmploi()
  const listePays = [...new Set(regions.map((r) => r.pays).filter((p): p is string => !!p))]
  const regionDuCompte = regions.find((r) => r.nom === compte.region || r.id === compte.region)

  // Un ancien compte n'a que « name » : le prénom et le nom s'en déduisent.
  const [prenomDeduit = '', ...reste] = compte.name.split(' ')
  const depart = {
    civilite: (compte.civilite ?? '') as CiviliteSaisie,
    prenom: compte.prenom ?? prenomDeduit,
    nom: compte.nom ?? reste.join(' '),
    naissance: compte.naissance ?? '',
    nationalite: compte.nationalite ?? '',
    telephone: chiffresDuNumero(compte.telephone),
    whatsapp: compte.whatsapp ?? false,
    email: compte.identifiant.includes('@') ? compte.identifiant : '',
    pays: profil?.pays ?? regionDuCompte?.pays ?? (listePays.length === 1 ? listePays[0] : ''),
    region: regionDuCompte?.nom ?? '',
    ville: profil?.ville ?? compte.ville ?? '',
    metiers: profil?.metiers ?? [],
    filiere: profil?.filieres?.[0] ?? '',
    domaine: profil?.domaines[0] ?? '',
    contrats: [...(profil?.contrats ?? [])] as string[],
    experience: profil?.experience ?? '',
    disponibilite: profil?.disponibilite && profil.metiers.length ? profil.disponibilite : '',
    competences: profil?.competences ?? [],
    apropos: profil?.apropos ?? '',
    cemac: profil?.mobiliteCemac ?? false,
    villes: profil?.villes ?? [],
    langues: (profil?.langues ?? []).map((l) => l.langue),
  }
  type Valeurs = typeof depart
  // Le projet professionnel n'est exigé qu'une fois commencé, ou le dossier déjà envoyé à YIBOLO.
  const envoye = !!profil?.statut
  const projetCommence = (v: Valeurs) => envoye || v.metiers.length > 0 || !!v.filiere || !!v.domaine || v.contrats.length > 0 || !!v.experience || !!v.disponibilite
  const schema = useMemo(
    () =>
      z
        .object({
          civilite: champCivilite(t('erreurs.civilite')),
          prenom: z.string().trim().min(1, t('erreurs.prenom')),
          nom: z.string().trim().min(1, t('erreurs.nom')),
          naissance: z.string(),
          nationalite: z.string(),
          telephone: z.string().refine(numeroValide, t('erreurs.telephone')),
          whatsapp: z.boolean(),
          email: z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, t('erreurs.email')),
          pays: z.string().min(1, t('erreurs.pays')),
          region: z.string().min(1, t('erreurs.region')),
          ville: z.string().min(1, t('erreurs.ville')),
          metiers: z.array(z.string()),
          filiere: z.string(),
          domaine: z.string(),
          contrats: z.array(z.string()),
          experience: z.string(),
          disponibilite: z.string(),
          competences: z.array(z.string()),
          apropos: z.string(),
          cemac: z.boolean(),
          villes: z.array(z.string()),
          langues: z.array(z.string()),
        })
        .superRefine((v, ctx) => {
          if (!envoye && !v.metiers.length && !v.filiere && !v.domaine && !v.contrats.length && !v.experience && !v.disponibilite) return
          const manque = (path: 'metiers' | 'filiere' | 'domaine' | 'contrats' | 'experience' | 'disponibilite', ok: boolean) => !ok && ctx.addIssue({ code: 'custom', path: [path], message: t(`erreurs.${path}`) })
          manque('metiers', v.metiers.length > 0)
          manque('filiere', !!v.filiere)
          manque('domaine', !!v.domaine)
          manque('contrats', v.contrats.length > 0)
          manque('experience', !!v.experience)
          manque('disponibilite', !!v.disponibilite)
        }),
    [t, envoye],
  )
  const { register, handleSubmit, watch, setValue, setError, formState, reset } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: depart })
  const modifie = aChange(watch(), depart)
  const e = formState.errors
  const choix = { shouldDirty: true, shouldValidate: formState.isSubmitted }
  const pays = watch('pays')
  const region = watch('region')
  const villesDuPays = useVillesDuDecoupage(pays)
  const toutesVilles = useVillesDuDecoupage()
  const villesDeLaRegion = villesDuPays.filter((v) => v.groupe === region)
  // Une ville déjà enregistrée, absente du découpage, reste proposée.
  const optionsVilles = depart.ville && region === depart.region && !villesDeLaRegion.some((v) => v.value === depart.ville) ? [{ value: depart.ville, label: depart.ville }, ...villesDeLaRegion] : villesDeLaRegion
  const [aConfirmer, setAConfirmer] = useState<Valeurs | null>(null)

  /** Enregistre le compte (identité, contact, lieu) et le profil professionnel (projet, mobilité, langues). */
  const sauver = async (v: Valeurs, telephoneVerifie = false) => {
    const telephone = formaterNumero(v.telephone)
    const prenom = v.prenom.trim()
    const nom = v.nom.trim()
    // Le département et l'arrondissement suivent la ville choisie ; le quartier ne vaut plus pour une autre ville.
    const memeVille = v.ville === (compte.ville ?? '')
    const arrondissement = memeVille ? undefined : arrondissements.find((a) => a.ville === v.ville && departements.find((d) => d.id === a.departement)?.region === v.region)
    await data.update('comptes', compte.id, {
      civilite: v.civilite || undefined,
      prenom,
      nom,
      name: `${prenom} ${nom}`,
      naissance: v.naissance || undefined,
      nationalite: v.nationalite || undefined,
      telephone,
      ...(telephoneVerifie ? { telephoneVerifie } : {}),
      whatsapp: v.whatsapp,
      // L'e-mail (ou, sans e-mail, le téléphone) est l'identifiant de connexion.
      identifiant: v.email.trim() || telephone,
      region: v.region,
      ville: v.ville,
      ...(arrondissement ? { departement: arrondissement.departement, arrondissement: arrondissement.id } : {}),
      ...(memeVille ? {} : { quartier: '' }),
    })
    // Rien du profil professionnel tant qu'il n'existe pas et que le projet n'est pas commencé.
    if (!profil && !projetCommence(v) && !v.langues.length && !v.villes.length && !v.cemac && !v.competences.length && !v.apropos.trim()) return { revalide: false }
    const experience = EXPERIENCES.find((x) => x === v.experience)
    const disponibilite = DISPONIBILITES.find((x) => x === v.disponibilite)
    const anciennes = profil?.langues ?? []
    return enregistrerProfil(compte.id, profil, {
      metiers: v.metiers,
      filieres: enTete(v.filiere, profil?.filieres),
      domaines: enTete(v.domaine, profil?.domaines),
      contrats: CONTRATS.filter((c) => v.contrats.includes(c)),
      ...(experience ? { experience } : {}),
      ...(disponibilite ? { disponibilite } : {}),
      competences: v.competences,
      apropos: v.apropos.trim(),
      pays: v.pays,
      ville: v.ville,
      mobiliteCemac: v.cemac,
      villes: v.villes,
      // Une langue gardée garde son niveau ; une nouvelle est « courant ».
      langues: v.langues.map((l) => anciennes.find((x) => x.langue === l) ?? { langue: l, niveau: 'courant' }),
    })
  }

  const apres = (revalide: boolean) => {
    toast.success(t('enregistre'), revalide ? { description: t('revalider') } : undefined)
    void navigate({ href: ROUTES.profil, ignoreBlocker: true })
  }

  const enregistrer = handleSubmit(
    async (v) => {
      const autres = comptes.filter((c) => c.id !== compte.id)
      const identifiant = v.email.trim() || formaterNumero(v.telephone)
      if (autres.some((c) => normaliserIdentifiant(c.identifiant) === normaliserIdentifiant(identifiant))) return setError('email', { message: t('erreurs.emailPris') })
      if (autres.some((c) => chiffresDuNumero(c.telephone) === chiffresDuNumero(v.telephone))) return setError('telephone', { message: t('erreurs.telephonePris') })
      // Un nouveau numéro : le code envoyé dessus le confirme avant l'enregistrement.
      if (chiffresDuNumero(v.telephone) !== chiffresDuNumero(compte.telephone)) return setAConfirmer(v)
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

  return (
    <form noValidate onSubmit={(ev) => void enregistrer(ev)} className="flex flex-col gap-2 lg:gap-4">
      <CarteCompte className="gap-5">
        <EnTeteCompte titre={t('titre')} texte={t('texte')} />
        <PhotoProfil compte={compte} profil={profil} />
      </CarteCompte>

      <div className="grid gap-2 lg:grid-cols-2 lg:items-start lg:gap-4">
        <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
          <Carte className="gap-3.5">
            <TitreCarte icone={UserRound}>{t('personnelles')}</TitreCarte>
            <fieldset className="flex flex-col gap-2" aria-invalid={!!e.civilite || undefined}>
              <legend className="mb-2 text-sm font-bold">
                {t('civilite')} <span className="text-destructive">*</span>
              </legend>
              <ToggleGroup type="single" variant="outline" value={watch('civilite')} onValueChange={(v) => v && setValue('civilite', CIVILITES.find((c) => c === v) ?? '', choix)}>
                {CIVILITES.map((c) => (
                  <ToggleGroupItem key={c} value={c}>
                    {tc(`personne.civilites.${c}`)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {e.civilite?.message && <p className="text-xs font-semibold text-destructive">{e.civilite.message}</p>}
            </fieldset>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Champ id="mp-prenom" label={t('prenom')} requis erreur={e.prenom?.message}>
                <Input id="mp-prenom" autoComplete="given-name" aria-invalid={!!e.prenom || undefined} {...register('prenom')} />
              </Champ>
              <Champ id="mp-nom" label={t('nom')} requis erreur={e.nom?.message}>
                <Input id="mp-nom" autoComplete="family-name" aria-invalid={!!e.nom || undefined} {...register('nom')} />
              </Champ>
              <Champ id="mp-naissance" label={t('naissance')} facultatif>
                <Input id="mp-naissance" type="date" {...register('naissance')} />
              </Champ>
              <Champ id="mp-nationalite" label={t('nationalite')} facultatif>
                <ListeDeroulante id="mp-nationalite" valeur={watch('nationalite')} onChange={(v) => setValue('nationalite', v, choix)} placeholder={t('choisir')} options={NATIONALITES.map((n) => ({ value: n, label: tc(`personne.nationalites.${n}`) }))} />
              </Champ>
              <Champ id="mp-telephone" label={t('telephone')} requis aide={t('telephoneAide')} erreur={e.telephone?.message}>
                <ChampTelephone id="mp-telephone" taille="md" autoComplete="tel" aria-invalid={!!e.telephone || undefined} {...register('telephone')} />
              </Champ>
              <Champ id="mp-email" label={t('email')} facultatif erreur={e.email?.message}>
                <Input id="mp-email" type="email" autoComplete="email" aria-invalid={!!e.email || undefined} {...register('email')} />
              </Champ>
            </div>
            <CaseACocher label={t('whatsapp')} checked={watch('whatsapp')} onCheckedChange={(v) => setValue('whatsapp', v === true, choix)} />
          </Carte>

          <Carte className="gap-3.5">
            <TitreCarte icone={BriefcaseBusiness}>{t('projet')}</TitreCarte>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Champ id="mp-metier" label={t('metier')} requis aide={t('metierAide')} erreur={e.metiers?.message} className="sm:col-span-2">
                <ListeEtiquettes id="mp-metier" valeurs={watch('metiers')} onChange={(v) => setValue('metiers', v, choix)} placeholder={t('metierPlaceholder')} invalide={!!e.metiers} />
              </Champ>
              <Champ id="mp-filiere" label={t('filiere')} requis erreur={e.filiere?.message}>
                <ListeDeroulante id="mp-filiere" valeur={watch('filiere')} onChange={(v) => setValue('filiere', v, choix)} placeholder={t('filierePlaceholder')} invalide={!!e.filiere} recherche={tc('formulaire.rechercherFiliere')} options={filieres.map((f) => ({ value: f.id, label: f.nom, motsCles: motsCles(f.id) }))} />
              </Champ>
              <Champ id="mp-domaine" label={t('domaine')} requis erreur={e.domaine?.message}>
                <ListeDeroulante id="mp-domaine" valeur={watch('domaine')} onChange={(v) => setValue('domaine', v, choix)} placeholder={t('domainePlaceholder')} invalide={!!e.domaine} recherche={tc('formulaire.rechercherDomaine')} options={domaines.map((d) => ({ value: d.id, label: d.nom }))} />
              </Champ>
              <Champ id="mp-experience" label={t('experience')} requis erreur={e.experience?.message}>
                <ListeDeroulante id="mp-experience" valeur={watch('experience')} onChange={(v) => setValue('experience', v, choix)} placeholder={t('choisir')} invalide={!!e.experience} options={EXPERIENCES.map((x) => ({ value: x, label: tc(`emploi.experiences.${x}`) }))} />
              </Champ>
              <Champ id="mp-disponibilite" label={t('disponibilite')} requis erreur={e.disponibilite?.message}>
                <ListeDeroulante id="mp-disponibilite" valeur={watch('disponibilite')} onChange={(v) => setValue('disponibilite', v, choix)} placeholder={t('choisir')} invalide={!!e.disponibilite} options={DISPONIBILITES.map((d) => ({ value: d, label: tc(`emploi.disponibilites.${d}`) }))} />
              </Champ>
            </div>
            <fieldset id="mp-contrats" className="flex flex-col gap-2" aria-invalid={!!e.contrats || undefined}>
              <legend className="mb-2 text-sm font-bold">
                {t('types')} <span className="text-destructive">*</span>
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
            <Champ id="mp-competences" label={t('competences')} facultatif aide={t('competencesAide')}>
              <ListeEtiquettes id="mp-competences" valeurs={watch('competences')} onChange={(v) => setValue('competences', v, choix)} placeholder={t('competencesPlaceholder')} />
            </Champ>
            <Champ id="mp-apropos" label={t('apropos')} facultatif aide={t('aproposAide')}>
              <Textarea id="mp-apropos" rows={3} maxLength={600} placeholder={t('aproposPlaceholder')} {...register('apropos')} />
            </Champ>
          </Carte>
        </div>

        <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
          <Carte className="gap-3.5">
            <TitreCarte icone={MapPin}>{t('localisation')}</TitreCarte>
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
          </Carte>

          <Carte className="gap-3.5">
            <TitreCarte icone={Bus}>{t('mobilite')}</TitreCarte>
            <CaseACocher label={t('cemac')} checked={watch('cemac')} onCheckedChange={(v) => setValue('cemac', v === true, choix)} />
            <Champ id="mp-villes" label={t('villes')} facultatif aide={t('villesAide')}>
              <ListeMultiple id="mp-villes" valeurs={watch('villes')} onChange={(v) => setValue('villes', v, choix)} placeholder={t('villesPlaceholder')} recherche={t('villeRecherche')} options={toutesVilles.map((v) => ({ value: v.value, label: v.label }))} />
            </Champ>
          </Carte>

          <Carte className="gap-3.5">
            <TitreCarte icone={Globe}>{t('langues')}</TitreCarte>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
              {[...langues, ...depart.langues.filter((l) => !langues.includes(l))].map((l) => (
                <CaseACocher key={l} label={l} checked={watch('langues').includes(l)} onCheckedChange={(x) => setValue('langues', x === true ? [...watch('langues'), l] : watch('langues').filter((y) => y !== l), choix)} />
              ))}
            </div>
          </Carte>
        </div>
      </div>

      <Encadre ton="info" icone={Info} className="mx-4 lg:hidden">
        {t('note')}
      </Encadre>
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
            void navigate({ href: ROUTES.profil, ignoreBlocker: true })
          }}
        >
          {t('annuler')}
        </Button>
        <Button type="submit" loading={formState.isSubmitting} disabled={!modifie}>
          {t('enregistrer')}
        </Button>
      </PiedFormulaire>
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
