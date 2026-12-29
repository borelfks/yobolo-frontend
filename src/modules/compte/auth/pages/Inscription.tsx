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
import { useComptes, useDecoupage } from '@/data/hooks'
import { ETAPES, PAR_TYPE, PROFILS, typeDuCompte, type Etape, type Profil, type TypeEtablissement } from '@/modules/compte/auth/authInscription'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { accueilEspace } from '@/modules/compte/auth/espaces'
import { chiffresDuNumero, formaterNumero, numeroValide } from '@/shared/utils/telephone'
import { ChoixProfil, NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { DocumentsEcole } from '@/modules/compte/auth/components/DocumentsEcole'
import { DocumentsEntreprise } from '@/modules/compte/auth/components/DocumentsEntreprise'
import { InfosConsultant, type InfosConsultantSaisies } from '@/modules/compte/auth/components/InfosConsultant'
import { InfosOrganisation, type InfosOrganisationSaisies } from '@/modules/compte/auth/components/InfosOrganisation'
import { JustificatifsConsultant } from '@/modules/compte/auth/components/JustificatifsConsultant'
import { NouveauMotDePasse } from '@/modules/compte/auth/components/NouveauMotDePasse'
import { creerConsultant, creerEntreprise, creerEtablissement } from '@/modules/compte/auth/inscriptionOrganisation'
import { TitreAuth } from '@/modules/compte/auth/components/TitreAuth'
import { VerificationCode } from '@/modules/compte/auth/components/VerificationCode'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { BarreEtapes, CaseACocher, Champ, ChampTelephone, ChampTexte, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { Lien } from '@/shared/ui/Lien'
import type { Compte, Lieu, TailleEntreprise } from '@/shared/types'
import { villeDuLieu } from '@/shared/utils/geographie'
import { normaliserIdentifiant, protegerMotDePasse } from '@/shared/utils/motDePasse'
import { CIVILITES, NATIONALITES } from '@/shared/utils/personne'
import { ROUTES } from '@/shared/utils/routes'
import { champCivilite, type CiviliteSaisie } from '@/shared/utils/civilite'

const LIEU = ['region', 'departement', 'arrondissement', 'quartier'] as const

/** Le profil d'un compte déjà enregistré (reprise de l'inscription). */
const profilDe = (c: Compte | null): Profil => (!c ? 'personne' : c.role === 'entreprise' ? 'entreprise' : c.role === 'consultant' ? 'consultant' : c.role === 'utilisateur' ? 'personne' : 'ecole')

/**
 * Créer un compte (planches « Personne physique » 1 à 4, « École » 2 à 4,
 * « Entreprise », « Consultant ») : chacun choisit son type de compte au départ
 * (demande du client du 2026-12-26, comme avant le 2026-12-14). Profil → Vous →
 * Votre accès → Code ; Profil → Infos → Code → Documents ; consultant : Profil →
 * Infos → Activité → Code → Justificatifs. Le compte est enregistré dès l'envoi
 * du code (numéro à confirmer), avec son mot de passe ; l'école entre ensuite
 * dans son espace sans validation, l'entreprise aussi mais ne publie qu'une fois
 * validée par YIBOLO ; un consultant n'est montré qu'une fois vérifié.
 */
export function Inscription() {
  const { t } = useTranslation('auth')
  const { t: tc } = useTranslation('common')
  const { t: tl } = useTranslation('layout')
  const comptes = useComptes()
  // Une organisation dont le numéro vient d'être confirmé à la connexion reprend ici, à l'étape des documents.
  const reprise = (useLocation().state as { reprise?: string } | null)?.reprise
  const [brouillon, setBrouillon] = useState<Compte | null>(() => comptes.find((c) => c.id === reprise) ?? null)
  // `?profil=entreprise` : le profil choisi d'avance (« Publier une offre » d'une personne).
  const [recherche] = useParametresRecherche()
  const demande = PROFILS.find((p) => p === recherche.get('profil'))
  const [profil, setProfil] = useState<Profil>(brouillon ? profilDe(brouillon) : (demande ?? 'personne'))
  const [etape, setEtape] = useState<Etape>(brouillon ? 'verification' : 'profil')
  const [typeEtab, setTypeEtab] = useState<TypeEtablissement>(typeDuCompte(brouillon?.typeEtablissement))
  // La saisie de « Infos » d'une école ou d'une entreprise, gardée pour y revenir (sans le mot de passe).
  const [saisie, setSaisie] = useState<Partial<InfosOrganisationSaisies>>({})
  const { signIn } = useSession()
  const navigate = useNavigate()
  const { arrondissements } = useDecoupage()
  const [envoi, setEnvoi] = useState(false)
  const entreprise = profil === 'entreprise'
  const consultant = profil === 'consultant'
  const etapes = ETAPES[profil === 'personne' ? 'personne' : consultant ? 'consultant' : 'ecole']
  const rang = etapes.indexOf(etape)
  // Le compte en cours de création (le sien) ne compte pas comme « déjà utilisé ».
  const autres = comptes.filter((c) => c.id !== brouillon?.id)
  const numeroPris = (tel: string) => autres.some((c) => chiffresDuNumero(c.telephone) === chiffresDuNumero(tel))
  const emailPris = (email: string) => !!email && autres.some((c) => normaliserIdentifiant(c.identifiant) === normaliserIdentifiant(email))
  const dejaPris = (v: { telephone: string; email: string }) => ({
    telephone: numeroPris(v.telephone) ? t('inscription.errors.phoneTaken') : undefined,
    email: emailPris(v.email) ? t('inscription.errors.emailTaken') : undefined,
  })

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
          civilite: champCivilite(t('inscription.errors.civilite')),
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
    defaultValues: { prenom: '', nom: '', civilite: '' as CiviliteSaisie, nationalite: '', region: '', departement: '', arrondissement: '', quartier: '', telephone: '', whatsapp: true, email: '', motDePasse: '', confirmation: '' },
  })

  // Le lieu (contrôlé) écrit dans le formulaire.
  const lieuPersonne: Lieu = { region: watchP('region'), departement: watchP('departement'), arrondissement: watchP('arrondissement'), quartier: watchP('quartier') }
  const changerLieu = (l: Lieu) => {
    const valider = etatP.isSubmitted || Object.keys(etatP.errors).length > 0
    for (const cle of LIEU) setP(cle, l[cle], { shouldValidate: valider })
  }
  const ep = etatP.errors
  const erreursLieu = { region: ep.region?.message, departement: ep.departement?.message, arrondissement: ep.arrondissement?.message, quartier: ep.quartier?.message }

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
        civilite: v.civilite || undefined,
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

  /** Les champs communs d'une école, d'une entreprise ou d'un consultant, numéro à confirmer. */
  const commun = async (v: InfosOrganisationSaisies | InfosConsultantSaisies) => ({
    identifiant: v.email.trim(),
    telephone: formaterNumero(v.telephone),
    avatar: '',
    statut: 'Validé' as const,
    telephoneVerifie: false,
    whatsapp: v.whatsapp,
    adresse: v.adresse,
    region: v.region,
    departement: v.departement,
    arrondissement: v.arrondissement,
    ville: villeDuLieu(v, arrondissements),
    quartier: v.quartier.trim(),
    motDePasse: await protegerMotDePasse(v.motDePasse),
  })

  /** Enregistre le compte d'une organisation et envoie le code. */
  const enregistrer = async (champs: () => Promise<Omit<Compte, 'id'>>) => {
    setEnvoi(true)
    try {
      await enregistrerBrouillon(await champs())
      setEtape('code')
    } catch {
      toast.error(t('inscription.errors.saveFailed'))
    } finally {
      setEnvoi(false)
    }
  }

  /** École ou entreprise, « Recevoir le code ». */
  const enregistrerOrganisation = (v: InfosOrganisationSaisies) => {
    const { motDePasse: _m, ...gardee } = v
    setSaisie(gardee)
    const regles = PAR_TYPE[typeEtab]
    void enregistrer(async () => ({
      ...(await commun(v)),
      ...(entreprise
        ? { role: 'entreprise' as const, subtitle: 'Entreprise', home: accueilEspace({ role: 'entreprise' }), domaines: v.domaines, taille: v.taille as TailleEntreprise }
        : { role: regles.role, subtitle: 'Administrateur', home: accueilEspace({ role: regles.role }), typeEtablissement: regles.type }),
      name: v.nom.trim(),
      sigle: v.sigle,
      responsable: v.responsable,
      fonction: v.fonction,
    }))
  }

  /** Consultant, « Recevoir le code » : un consultant est une personne. */
  const enregistrerConsultant = (v: InfosConsultantSaisies) =>
    void enregistrer(async () => ({
      ...(await commun(v)),
      role: 'consultant' as const,
      subtitle: 'Consultant',
      home: accueilEspace({ role: 'consultant' }),
      name: `${v.prenom.trim()} ${v.nom.trim()}`,
      prenom: v.prenom.trim(),
      nom: v.nom.trim(),
      civilite: v.civilite || undefined,
      nationalite: v.nationalite,
      titre: v.titre.trim(),
      domaines: v.domaines,
      experience: v.experience,
      prestations: v.prestations,
      modes: v.modes,
      langues: v.langues,
      apropos: v.apropos.trim(),
    }))

  /** Le bon code est saisi : le numéro est confirmé ; la personne est connectée, une organisation passe aux documents. */
  const numeroConfirme = async () => {
    if (!brouillon) return
    const confirme = await data.update('comptes', brouillon.id, { telephoneVerifie: true })
    if (!confirme) {
      toast.error(t('inscription.errors.saveFailed'))
      return
    }
    setBrouillon(confirme)
    if (confirme.role !== 'utilisateur') return setEtape('verification')
    signIn(confirme)
    toast.success(t('inscription.bienvenue', { name: confirme.prenom ?? confirme.name }))
    navigate({ href: ROUTES.accueil })
  }

  /**
   * « Créer mon compte » d'une organisation : l'école (sans validation),
   * l'entreprise ou le consultant (« En attente » de validation par YIBOLO) est
   * enregistré, le compte y est rattaché, connecté, et arrive sur son tableau de bord.
   */
  const terminer = async (creer: (b: Compte) => Promise<Compte>, message: (c: Compte) => string) => {
    if (!brouillon) return
    setEnvoi(true)
    try {
      const rattache = await creer(brouillon)
      signIn(rattache)
      toast.success(message(rattache))
      // L'accueil, comme tout le monde (2026-12-28) ; son espace s'ouvre par « Gérer mon espace ».
      navigate({ href: ROUTES.accueil })
    } catch {
      toast.error(t('inscription.errors.saveFailed'))
      setEnvoi(false)
    }
  }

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

        {/* --- Le type de compte --- */}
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
            <fieldset className="flex flex-col gap-1.5" aria-invalid={!!ep.civilite || undefined}>
              <legend className="mb-1.5 text-sm font-bold text-foreground">{t('inscription.champs.civilite')}</legend>
              <RadioGroup value={watchP('civilite')} onValueChange={(v) => setP('civilite', v as CiviliteSaisie, { shouldValidate: true })} aria-label={t('inscription.champs.civilite')} className="flex flex-wrap gap-2.5">
                {CIVILITES.map((c) => (
                  <RadioGroupOption key={c} value={c}>
                    {tc(`personne.civilites.${c}`)}
                  </RadioGroupOption>
                ))}
              </RadioGroup>
              {ep.civilite?.message && <p className="text-xs font-semibold text-destructive">{ep.civilite?.message}</p>}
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
            <ChampsLieu grand titre={t('inscription.champs.residence')} aide={t('inscription.champs.residenceAide')} valeur={lieuPersonne} onChange={changerLieu} erreurs={erreursLieu} />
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
            <NouveauMotDePasse id="insc" motDePasse={registerP('motDePasse')} confirmation={registerP('confirmation')} valeur={watchP('motDePasse')} erreurs={{ motDePasse: ep.motDePasse?.message, confirmation: ep.confirmation?.message }} />
            <p className="text-meta text-muted-foreground">
              <Trans t={t} i18nKey="inscription.cgu" components={{ lien: <Lien to={ROUTES.terms} className="font-bold text-primary" /> }} />
            </p>
            <NavigationEtapes onRetour={precedente} suivant={t('inscription.recevoirCode')} envoi={envoi} />
          </form>
        )}

        {/* --- Consultant : « Infos » et « Activité » (revenu d'une étape suivante, le formulaire repart du compte enregistré) --- */}
        {consultant && (etape === 'infos' || etape === 'activite') && (
          <InfosConsultant partie={etape} onPartie={setEtape} reprise={brouillon} envoi={envoi} dejaPris={dejaPris} onValider={enregistrerConsultant} />
        )}

        {/* --- École ou entreprise : « Infos » --- */}
        {!consultant && etape === 'infos' && (
          <InfosOrganisation entreprise={entreprise} typeEtab={typeEtab} onTypeEtab={setTypeEtab} valeurs={saisie} envoi={envoi} dejaPris={dejaPris} onRetour={() => setEtape('profil')} onValider={enregistrerOrganisation} />
        )}

        {/* --- Code reçu sur le téléphone (OTP) --- */}
        {etape === 'code' && <VerificationCode telephone={brouillon?.telephone ?? ''} onVerifie={numeroConfirme} />}

        {/* --- École, entreprise ou consultant : « Documents » --- */}
        {etape === 'verification' &&
          (consultant ? (
            <JustificatifsConsultant envoi={envoi} onRetour={() => setEtape('activite')} onValider={(j) => void terminer((b) => creerConsultant(b, j), () => t('inscription.consultant.cree'))} />
          ) : entreprise ? (
            <DocumentsEntreprise envoi={envoi} onRetour={() => setEtape('infos')} onValider={(d) => void terminer((b) => creerEntreprise(b, d), () => t('inscription.entreprise.creee'))} />
          ) : (
            <DocumentsEcole typeEtab={typeEtab} envoi={envoi} onRetour={() => setEtape('infos')} onValider={(d) => void terminer((b) => creerEtablissement(b, d), (c) => t('inscription.bienvenue', { name: c.name }))} />
          ))}
      </CarteAuth>
    </CadreAuth>
  )
}
