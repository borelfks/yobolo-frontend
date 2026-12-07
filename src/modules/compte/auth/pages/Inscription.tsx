import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { CadreAuth, CarteAuth } from '@/app/layouts/AuthLayout'
import { data } from '@/data'
import { useComptes, useDecoupage, useDomainesActivite } from '@/data/hooks'
import { ETAPES, FONCTIONS, PAR_TYPE, typeDuCompte, type Etape, type Profil, type TypeEtablissement } from '@/modules/compte/auth/authInscription'
import { chiffresDuNumero, formaterNumero, numeroValide } from '@/shared/utils/telephone'
import { ChoixProfil, ChoixTypeEtablissement, NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { DocumentsEcole } from '@/modules/compte/auth/components/DocumentsEcole'
import { DocumentsEntreprise } from '@/modules/compte/auth/components/DocumentsEntreprise'
import { InfosConsultant, type InfosConsultantSaisies } from '@/modules/compte/auth/components/InfosConsultant'
import { JustificatifsConsultant } from '@/modules/compte/auth/components/JustificatifsConsultant'
import { creerConsultant, creerEntreprise, creerEtablissement } from '@/modules/compte/auth/inscriptionOrganisation'
import { TitreAuth } from '@/modules/compte/auth/components/TitreAuth'
import { VerificationCode } from '@/modules/compte/auth/components/VerificationCode'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { BarreEtapes, CaseACocher, Champ, ChampMotDePasse, ChampTelephone, ChampTexte, JaugeMotDePasse, ListeDeroulante, ListeMultiple } from '@/shared/blocs/Formulaire'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { Lien } from '@/shared/ui/Lien'
import type { Compte, Lieu, TailleEntreprise } from '@/shared/types'
import { FONCTIONS_ENTREPRISE, TAILLES_ENTREPRISE } from '@/shared/utils/emploi'
import { villeDuLieu } from '@/shared/utils/geographie'
import { normaliserIdentifiant, protegerMotDePasse } from '@/shared/utils/motDePasse'
import { CIVILITES, NATIONALITES } from '@/shared/utils/personne'
import { ROUTES } from '@/shared/utils/routes'

const LIEU = ['region', 'departement', 'arrondissement', 'quartier'] as const

/**
 * Créer un compte (planches « Personne physique » 1 à 4, « École » 2 à 4 et
 * « Entreprise », « Consultant ») : Profil → Vous → Votre accès → Code, ou
 * Profil → Infos → Code → Documents. Le compte est enregistré dès l'envoi du
 * code (numéro à confirmer) ; l'école entre ensuite dans son espace sans
 * validation, une entreprise aussi, mais ne publie qu'une fois validée par
 * YIBOLO ; un consultant n'est montré qu'une fois ses justificatifs vérifiés.
 */
export function Inscription() {
  const { t } = useTranslation('auth')
  const { t: tc } = useTranslation('common')
  const { t: tl } = useTranslation('layout')
  const comptes = useComptes()
  // Une école dont le numéro vient d'être confirmé à la connexion reprend ici, à l'étape des pièces.
  const reprise = (useLocation().state as { reprise?: string } | null)?.reprise
  const [brouillon, setBrouillon] = useState<Compte | null>(() => comptes.find((c) => c.id === reprise) ?? null)
  const [profil, setProfil] = useState<Profil>(brouillon ? (brouillon.role === 'entreprise' ? 'entreprise' : brouillon.role === 'consultant' ? 'consultant' : 'ecole') : 'personne')
  const entreprise = profil === 'entreprise'
  const consultant = profil === 'consultant'
  const domaines = useDomainesActivite()
  const [typeEtab, setTypeEtab] = useState<TypeEtablissement>(typeDuCompte(brouillon?.typeEtablissement))
  const [etape, setEtape] = useState<Etape>(brouillon ? 'verification' : 'profil')
  const { signIn } = useSession()
  const navigate = useNavigate()
  const { arrondissements } = useDecoupage()
  const [envoi, setEnvoi] = useState(false)
  const etapes = ETAPES[profil === 'personne' ? 'personne' : 'ecole']
  const rang = etapes.indexOf(etape)
  const reglesType = PAR_TYPE[typeEtab]
  // Le compte en cours de création (le sien) ne compte pas comme « déjà utilisé ».
  const autres = comptes.filter((c) => c.id !== brouillon?.id)
  const numeroPris = (tel: string) => autres.some((c) => chiffresDuNumero(c.telephone) === chiffresDuNumero(tel))
  const emailPris = (email: string) => !!email && autres.some((c) => normaliserIdentifiant(c.identifiant) === normaliserIdentifiant(email))

  /** Le compte est enregistré dès l'envoi du code ; un retour à l'étape précédente met à jour ce même compte. */
  const enregistrerBrouillon = async (champs: Omit<Compte, 'id'>) => {
    const enregistre = brouillon ? await data.update('comptes', brouillon.id, champs) : await data.create('comptes', champs, 'compte')
    if (enregistre) setBrouillon(enregistre)
    return enregistre
  }

  /* --- Personne physique --- */
  const schemaPersonne = useMemo(
    () =>
      z
        .object({
          prenom: z.string().trim().min(1, t('inscription.errors.prenom')),
          nom: z.string().trim().min(1, t('inscription.errors.nom')),
          civilite: z.enum(CIVILITES),
          nationalite: z.string().min(1, t('inscription.errors.nationalite')),
          region: z.string().min(1, tc('geographie.erreurs.region')),
          departement: z.string().min(1, tc('geographie.erreurs.departement')),
          arrondissement: z.string().min(1, tc('geographie.erreurs.arrondissement')),
          quartier: z.string().trim().min(1, tc('geographie.erreurs.quartier')),
          telephone: z.string().refine(numeroValide, t('inscription.errors.phoneFormat')),
          whatsapp: z.boolean(),
          email: z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, t('inscription.errors.email')),
          motDePasse: z.string().min(8, t('inscription.errors.passwordLength')),
          confirmation: z.string(),
        })
        .refine((v) => v.motDePasse === v.confirmation, { path: ['confirmation'], message: t('inscription.errors.passwordMatch') }),
    [t, tc],
  )
  const { register: registerP, watch: watchP, getValues: getP, setError: errorP, trigger: triggerP, formState: etatP, setValue: setP } = useForm({
    resolver: zodResolver(schemaPersonne),
    // Revalidé à chaque saisie une fois le champ quitté : un message disparaît dès que le champ est corrigé.
    mode: 'onTouched',
    defaultValues: { prenom: '', nom: '', civilite: 'Monsieur' as const, nationalite: '', region: '', departement: '', arrondissement: '', quartier: '', telephone: '', whatsapp: true, email: '', motDePasse: '', confirmation: '' },
  })

  /* --- École : « Infos » --- */
  const schemaEcole = useMemo(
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
  const { register: registerE, watch: watchE, getValues: getE, setError: errorE, handleSubmit: handleSubmitE, formState: etatE, setValue: setE } = useForm({
    resolver: zodResolver(schemaEcole),
    mode: 'onTouched',
    // Une reprise après la connexion repart des informations déjà enregistrées (sauf le mot de passe).
    defaultValues: {
      nom: brouillon?.name ?? '',
      sigle: brouillon?.sigle ?? '',
      responsable: brouillon?.responsable ?? '',
      fonction: brouillon?.fonction ?? '',
      telephone: brouillon ? chiffresDuNumero(brouillon.telephone).slice(-9) : '',
      whatsapp: brouillon?.whatsapp ?? true,
      email: brouillon?.identifiant ?? '',
      region: brouillon?.region ?? '',
      departement: brouillon?.departement ?? '',
      arrondissement: brouillon?.arrondissement ?? '',
      quartier: brouillon?.quartier ?? '',
      adresse: brouillon?.adresse ?? '',
      domaines: brouillon?.domaines ?? [],
      taille: brouillon?.taille ?? '',
      motDePasse: '',
      confirmation: '',
    },
  })

  // Le lieu (contrôlé) écrit dans le formulaire du profil choisi.
  const lieuPersonne: Lieu = { region: watchP('region'), departement: watchP('departement'), arrondissement: watchP('arrondissement'), quartier: watchP('quartier') }
  const lieuEcole: Lieu = { region: watchE('region'), departement: watchE('departement'), arrondissement: watchE('arrondissement'), quartier: watchE('quartier') }
  const changerLieu = (f: 'personne' | 'ecole', l: Lieu) => {
    const etat = f === 'personne' ? etatP : etatE
    const valider = etat.isSubmitted || Object.keys(etat.errors).length > 0
    const fixer = (f === 'personne' ? setP : setE) as (nom: keyof Lieu, valeur: string, options: { shouldValidate: boolean }) => void
    for (const cle of LIEU) fixer(cle, l[cle], { shouldValidate: valider })
  }
  const erreursLieu = (e: Partial<Record<keyof Lieu, { message?: string }>>) => ({ region: e.region?.message, departement: e.departement?.message, arrondissement: e.arrondissement?.message, quartier: e.quartier?.message })

  /** Personne physique, « Recevoir le code » : le compte est enregistré, numéro à confirmer. */
  const enregistrerPersonne = async () => {
    const v = getP()
    setEnvoi(true)
    try {
      const telephone = formaterNumero(v.telephone)
      await enregistrerBrouillon({
        identifiant: v.email.trim() || telephone,
        telephone,
        role: 'utilisateur',
        name: `${v.prenom.trim()} ${v.nom.trim()}`,
        subtitle: 'Utilisateur',
        avatar: '',
        home: ROUTES.accueil,
        statut: 'Validé',
        prenom: v.prenom.trim(),
        nom: v.nom.trim(),
        civilite: v.civilite,
        nationalite: v.nationalite,
        region: v.region,
        departement: v.departement,
        arrondissement: v.arrondissement,
        ville: villeDuLieu(v, arrondissements),
        quartier: v.quartier.trim(),
        whatsapp: v.whatsapp,
        telephoneVerifie: false,
        motDePasse: await protegerMotDePasse(v.motDePasse),
      })
      setEtape('code')
    } catch {
      toast.error(t('inscription.errors.saveFailed'))
    } finally {
      setEnvoi(false)
    }
  }

  /** École ou entreprise, « Recevoir le code » : le compte est enregistré, numéro à confirmer. */
  const enregistrerEcole = async () => {
    const v = getE()
    setEnvoi(true)
    try {
      await enregistrerBrouillon({
        identifiant: v.email.trim(),
        telephone: formaterNumero(v.telephone),
        ...(entreprise
          ? { role: 'entreprise' as const, subtitle: 'Entreprise', home: ROUTES.accueil, domaines: v.domaines, taille: v.taille as TailleEntreprise }
          : { role: reglesType.role, subtitle: 'Administrateur', home: ROUTES.pro.root, typeEtablissement: reglesType.type }),
        name: v.nom.trim(),
        avatar: '',
        sigle: v.sigle,
        responsable: v.responsable,
        fonction: v.fonction,
        adresse: v.adresse,
        whatsapp: v.whatsapp,
        region: v.region,
        departement: v.departement,
        arrondissement: v.arrondissement,
        ville: villeDuLieu(v, arrondissements),
        quartier: v.quartier.trim(),
        telephoneVerifie: false,
        statut: 'Validé',
        motDePasse: await protegerMotDePasse(v.motDePasse),
      })
      setEtape('code')
    } catch {
      toast.error(t('inscription.errors.saveFailed'))
    } finally {
      setEnvoi(false)
    }
  }

  /** Consultant, « Recevoir le code » : le compte est enregistré, numéro à confirmer. */
  const enregistrerConsultant = async (v: InfosConsultantSaisies) => {
    setEnvoi(true)
    try {
      const cabinet = v.genre === 'cabinet'
      await enregistrerBrouillon({
        identifiant: v.email.trim(),
        telephone: formaterNumero(v.telephone),
        role: 'consultant',
        subtitle: 'Consultant',
        home: ROUTES.accueil,
        name: cabinet ? v.raison.trim() : `${v.prenom.trim()} ${v.nom.trim()}`,
        prenom: cabinet ? undefined : v.prenom.trim(),
        nom: cabinet ? undefined : v.nom.trim(),
        avatar: '',
        genreConsultant: v.genre,
        titre: v.titre.trim(),
        domaines: v.domaines,
        experience: v.experience,
        sigle: cabinet ? v.sigle : undefined,
        responsable: cabinet ? v.responsable : undefined,
        fonction: cabinet ? v.fonction : undefined,
        adresse: v.adresse,
        whatsapp: v.whatsapp,
        region: v.region,
        departement: v.departement,
        arrondissement: v.arrondissement,
        ville: villeDuLieu(v, arrondissements),
        quartier: v.quartier.trim(),
        telephoneVerifie: false,
        statut: 'Validé',
        motDePasse: await protegerMotDePasse(v.motDePasse),
      })
      setEtape('code')
    } catch {
      toast.error(t('inscription.errors.saveFailed'))
    } finally {
      setEnvoi(false)
    }
  }

  /** Le bon code est saisi : le numéro est confirmé ; la personne est connectée, l'école passe aux documents. */
  const numeroConfirme = async () => {
    if (!brouillon) return
    const confirme = await data.update('comptes', brouillon.id, { telephoneVerifie: true })
    if (!confirme) {
      toast.error(t('inscription.errors.saveFailed'))
      return
    }
    setBrouillon(confirme)
    if (confirme.role !== 'utilisateur') {
      setEtape('verification')
      return
    }
    signIn(confirme)
    toast.success(t('inscription.bienvenue', { name: confirme.prenom ?? confirme.name }))
    navigate({ href: ROUTES.accueil })
  }

  /**
   * « Créer mon compte » d'une organisation : l'école (sans validation) ou
   * l'entreprise (« En attente » de validation par YIBOLO) est enregistrée,
   * le compte y est rattaché et connecté.
   */
  const terminer = async (creer: (b: Compte) => Promise<Compte>, message: (c: Compte) => string, vers: string) => {
    if (!brouillon) return
    setEnvoi(true)
    try {
      const rattache = await creer(brouillon)
      signIn(rattache)
      toast.success(message(rattache))
      navigate({ href: vers })
    } catch {
      toast.error(t('inscription.errors.saveFailed'))
    } finally {
      setEnvoi(false)
    }
  }

  const ep = etatP.errors
  const ee = etatE.errors
  const precedente = rang > 0 ? () => setEtape(etapes[rang - 1]!) : undefined
  const textes =
    etape === 'verification'
      ? consultant
        ? { titre: t('inscription.consultant.justificatifsTitre'), texte: t('inscription.consultant.justificatifsTexte') }
        : { titre: entreprise ? t('inscription.entreprise.documentsTitre') : t('inscription.verification.title', { profile: t(`inscription.types.${typeEtab}.nom`) }), texte: t('inscription.verification.text') }
      : { titre: t(`inscription.titres.${etape}.titre`), texte: t(`inscription.titres.${etape}.texte`) }

  return (
    <CadreAuth texte={tl('authLayout.dejaCompte')}>
      <CarteAuth largeur={etape === 'code' ? 'code' : 'large'} centree={etape === 'code'}>
        {etape === 'code' && (
          <Button variant="link-muted" className="self-start" onClick={precedente}>
            <ArrowLeft aria-hidden />
            {t('inscription.back')}
          </Button>
        )}
        <BarreEtapes nombre={etapes.length} courante={rang} noms={etapes.map((e) => (consultant && e === 'verification' ? t('inscription.consultant.etapeJustificatifs') : t(`inscription.steps.${e}`)))} />
        <TitreAuth taille="inscription" titre={textes.titre} texte={textes.texte} />

        {etape === 'profil' && (
          <>
            <ChoixProfil valeur={profil} onChange={setProfil} />
            <NavigationEtapes suivant={t('inscription.continue')} onSuivant={() => setEtape(etapes[1]!)} />
          </>
        )}

        {/* --- Personne physique : « Vous » --- */}
        {etape === 'vous' && (
          <form
            noValidate
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault()
              void triggerP(['prenom', 'nom', 'civilite', 'nationalite', ...LIEU]).then((ok) => ok && setEtape('acces'))
            }}
          >
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Champ id="insc-prenom" label={t('inscription.champs.prenom')} erreur={ep.prenom?.message}>
                <ChampTexte id="insc-prenom" autoComplete="given-name" placeholder={t('inscription.exemples.prenom')} aria-invalid={!!ep.prenom || undefined} {...registerP('prenom')} />
              </Champ>
              <Champ id="insc-nom" label={t('inscription.champs.nom')} erreur={ep.nom?.message}>
                <ChampTexte id="insc-nom" autoComplete="family-name" placeholder={t('inscription.exemples.nom')} aria-invalid={!!ep.nom || undefined} {...registerP('nom')} />
              </Champ>
            </div>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-sm font-bold text-foreground">{t('inscription.champs.civilite')}</legend>
              <RadioGroup value={watchP('civilite')} onValueChange={(v) => setP('civilite', v as (typeof CIVILITES)[number])} aria-label={t('inscription.champs.civilite')} className="flex flex-wrap gap-2.5">
                {CIVILITES.map((c) => (
                  <RadioGroupOption key={c} value={c}>
                    {tc(`personne.civilites.${c}`)}
                  </RadioGroupOption>
                ))}
              </RadioGroup>
            </fieldset>
            <Champ id="insc-nationalite" label={t('inscription.champs.nationalite')} erreur={ep.nationalite?.message}>
              <ListeDeroulante
                id="insc-nationalite"
                grand
                valeur={watchP('nationalite')}
                onChange={(v) => setP('nationalite', v, { shouldValidate: etatP.isSubmitted || !!ep.nationalite })}
                placeholder={t('inscription.champs.choisirNationalite')}
                invalide={!!ep.nationalite}
                options={NATIONALITES.map((n) => ({ value: n, label: tc(`personne.nationalites.${n}`) }))}
              />
            </Champ>
            <ChampsLieu grand titre={t('inscription.champs.residence')} aide={t('inscription.champs.residenceAide')} valeur={lieuPersonne} onChange={(l) => changerLieu('personne', l)} erreurs={erreursLieu(ep)} />
            <NavigationEtapes onRetour={precedente} suivant={t('inscription.continue')} />
          </form>
        )}

        {/* --- Personne physique : « Votre accès » --- */}
        {etape === 'acces' && (
          <form
            noValidate
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault()
              void triggerP().then((ok) => {
                if (!ok) return
                const v = getP()
                if (numeroPris(v.telephone)) return errorP('telephone', { message: t('inscription.errors.phoneTaken') })
                if (emailPris(v.email)) return errorP('email', { message: t('inscription.errors.emailTaken') })
                void enregistrerPersonne()
              })
            }}
          >
            <Champ id="insc-tel" label={t('inscription.champs.telephone')} erreur={ep.telephone?.message}>
              <ChampTelephone id="insc-tel" autoComplete="tel" aria-invalid={!!ep.telephone || undefined} {...registerP('telephone')} />
              <CaseACocher className="mt-1" label={t('inscription.champs.whatsapp')} checked={watchP('whatsapp')} onCheckedChange={(v) => setP('whatsapp', v === true)} />
            </Champ>
            <Champ id="insc-email" label={t('inscription.champs.emailFacultatif')} erreur={ep.email?.message}>
              <ChampTexte id="insc-email" type="email" autoComplete="email" placeholder={t('inscription.exemples.email')} aria-invalid={!!ep.email || undefined} {...registerP('email')} />
            </Champ>
            <div className="grid items-start gap-3.5 sm:grid-cols-2">
              <Champ id="insc-mdp" label={t('inscription.champs.motDePasse')} erreur={ep.motDePasse?.message}>
                <ChampMotDePasse id="insc-mdp" autoComplete="new-password" aria-invalid={!!ep.motDePasse || undefined} {...registerP('motDePasse')} />
                <JaugeMotDePasse motDePasse={watchP('motDePasse')} aide={t('inscription.champs.motDePasseAide')} />
              </Champ>
              <Champ id="insc-confirmation" label={t('inscription.champs.confirmation')} erreur={ep.confirmation?.message}>
                <ChampMotDePasse id="insc-confirmation" autoComplete="new-password" aria-invalid={!!ep.confirmation || undefined} {...registerP('confirmation')} />
              </Champ>
            </div>
            <p className="text-meta text-muted-foreground">
              <Trans t={t} i18nKey="inscription.cgu" components={{ lien: <Lien to={ROUTES.terms} className="font-bold text-primary" /> }} />
            </p>
            <NavigationEtapes onRetour={precedente} suivant={t('inscription.recevoirCode')} envoi={envoi} />
          </form>
        )}

        {/* --- Consultant : « Infos » --- */}
        {etape === 'infos' && consultant && (
          <InfosConsultant
            brouillon={brouillon}
            envoi={envoi}
            dejaPris={(v) => ({ telephone: numeroPris(v.telephone) ? t('inscription.errors.phoneTaken') : undefined, email: emailPris(v.email) ? t('inscription.errors.emailTaken') : undefined })}
            onRetour={() => setEtape('profil')}
            onValider={(v) => void enregistrerConsultant(v)}
          />
        )}

        {/* --- École ou entreprise : « Infos » --- */}
        {etape === 'infos' && !consultant && (
          <form
            noValidate
            className="flex flex-col gap-5"
            onSubmit={handleSubmitE((v) => {
              if (numeroPris(v.telephone)) return errorE('telephone', { message: t('inscription.errors.phoneTaken') })
              if (emailPris(v.email)) return errorE('email', { message: t('inscription.errors.emailTaken') })
              void enregistrerEcole()
            })}
          >
            {!entreprise && <ChoixTypeEtablissement valeur={typeEtab} onChange={setTypeEtab} />}
            <div className="grid gap-3.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Champ id="insc-etab" label={entreprise ? t('inscription.entreprise.nom') : t('inscription.infos.fields.nom')} requis={entreprise} erreur={ee.nom?.message}>
                <ChampTexte id="insc-etab" placeholder={entreprise ? t('inscription.entreprise.nomExemple') : t(typeEtab === 'auto' ? 'inscription.infos.exemples.nomAuto' : 'inscription.infos.exemples.nom')} aria-invalid={!!ee.nom || undefined} {...registerE('nom')} />
              </Champ>
              <Champ id="insc-sigle" label={t('inscription.infos.fields.sigle')}>
                <ChampTexte id="insc-sigle" placeholder={entreprise ? t('inscription.entreprise.sigleExemple') : t('inscription.infos.exemples.sigle')} {...registerE('sigle')} />
              </Champ>
            </div>
            {entreprise && (
              <div className="grid items-start gap-3.5 sm:grid-cols-2">
                <Champ id="insc-domaines" label={t('inscription.entreprise.domaine')} requis erreur={ee.domaines?.message}>
                  <ListeMultiple
                    id="insc-domaines"
                    grand
                    valeurs={watchE('domaines')}
                    onChange={(v) => setE('domaines', v, { shouldValidate: etatE.isSubmitted })}
                    placeholder={t('inscription.entreprise.choisirDomaine')}
                    invalide={!!ee.domaines}
                    options={domaines.map((d) => ({ value: d.id, label: d.nom }))}
                  />
                </Champ>
                <Champ id="insc-taille" label={t('inscription.entreprise.taille')} requis erreur={ee.taille?.message}>
                  <ListeDeroulante
                    id="insc-taille"
                    grand
                    valeur={watchE('taille')}
                    onChange={(v) => setE('taille', v, { shouldValidate: etatE.isSubmitted })}
                    placeholder={t('inscription.entreprise.choisirTaille')}
                    invalide={!!ee.taille}
                    options={TAILLES_ENTREPRISE.map((k) => ({ value: k, label: tc(`emploi.tailles.${k}`) }))}
                  />
                </Champ>
              </div>
            )}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Champ id="insc-responsable" label={t('inscription.infos.fields.responsable')}>
                <ChampTexte id="insc-responsable" placeholder={t('inscription.infos.exemples.responsable')} {...registerE('responsable')} />
              </Champ>
              <Champ id="insc-fonction" label={t('inscription.infos.fields.fonction')}>
                <ListeDeroulante
                  id="insc-fonction"
                  grand
                  valeur={watchE('fonction')}
                  onChange={(v) => setE('fonction', v)}
                  placeholder={t('inscription.infos.choisirFonction')}
                  options={entreprise ? FONCTIONS_ENTREPRISE.map((f) => ({ value: f, label: tc(`emploi.fonctions.${f}`) })) : FONCTIONS.map((f) => ({ value: f, label: t(`inscription.fonctions.${f}`) }))}
                />
              </Champ>
            </div>
            <div className="grid items-start gap-3.5 sm:grid-cols-2">
              <Champ id="insc-etab-tel" label={t('inscription.infos.fields.telephone')} erreur={ee.telephone?.message}>
                <ChampTelephone id="insc-etab-tel" autoComplete="tel" aria-invalid={!!ee.telephone || undefined} {...registerE('telephone')} />
                <CaseACocher className="mt-1" label={t('inscription.champs.whatsapp')} checked={watchE('whatsapp')} onCheckedChange={(v) => setE('whatsapp', v === true)} />
              </Champ>
              <Champ id="insc-etab-email" label={t('inscription.infos.fields.email')} erreur={ee.email?.message}>
                <ChampTexte id="insc-etab-email" type="email" autoComplete="email" placeholder={entreprise ? t('inscription.entreprise.emailExemple') : t('inscription.infos.exemples.email')} aria-invalid={!!ee.email || undefined} {...registerE('email')} />
              </Champ>
            </div>
            <div className="flex flex-col gap-2.5">
              <ChampsLieu grand titre={entreprise ? t('inscription.entreprise.lieu') : t('inscription.champs.lieu')} valeur={lieuEcole} onChange={(l) => changerLieu('ecole', l)} erreurs={erreursLieu(ee)} />
              <Champ id="insc-adresse" label={t('inscription.infos.fields.adresse')}>
                <ChampTexte id="insc-adresse" placeholder={t('inscription.infos.exemples.adresse')} {...registerE('adresse')} />
              </Champ>
            </div>
            <div className="grid items-start gap-3.5 sm:grid-cols-2">
              <Champ id="insc-etab-mdp" label={t('inscription.infos.fields.motDePasse')} erreur={ee.motDePasse?.message}>
                <ChampMotDePasse id="insc-etab-mdp" autoComplete="new-password" aria-invalid={!!ee.motDePasse || undefined} {...registerE('motDePasse')} />
                <JaugeMotDePasse motDePasse={watchE('motDePasse')} aide={t('inscription.champs.motDePasseAide')} />
              </Champ>
              <Champ id="insc-etab-confirmation" label={t('inscription.infos.fields.confirmation')} erreur={ee.confirmation?.message}>
                <ChampMotDePasse id="insc-etab-confirmation" autoComplete="new-password" aria-invalid={!!ee.confirmation || undefined} {...registerE('confirmation')} />
              </Champ>
            </div>
            <NavigationEtapes onRetour={precedente} suivant={t('inscription.recevoirCode')} envoi={envoi} />
          </form>
        )}

        {/* --- Code reçu sur le téléphone (OTP) --- */}
        {etape === 'code' && <VerificationCode telephone={brouillon?.telephone ?? ''} onVerifie={numeroConfirme} />}

        {/* --- École, entreprise ou consultant : « Documents » --- */}
        {etape === 'verification' &&
          (consultant ? (
            <JustificatifsConsultant
              genre={brouillon?.genreConsultant ?? 'independant'}
              envoi={envoi}
              onRetour={() => setEtape('infos')}
              onValider={(j) => void terminer((b) => creerConsultant(b, j), () => t('inscription.consultant.cree'), ROUTES.accueil)}
            />
          ) : entreprise ? (
            <DocumentsEntreprise envoi={envoi} onRetour={() => setEtape('infos')} onValider={(d) => void terminer((b) => creerEntreprise(b, d), () => t('inscription.entreprise.creee'), ROUTES.entreprise.root)} />
          ) : (
            <DocumentsEcole typeEtab={typeEtab} envoi={envoi} onRetour={() => setEtape('infos')} onValider={(d) => void terminer((b) => creerEtablissement(b, d), (c) => t('connexion.welcome', { name: c.name }), ROUTES.accueil)} />
          ))}
      </CarteAuth>
    </CadreAuth>
  )
}
