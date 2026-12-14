import { useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { CadreAuth, CarteAuth } from '@/app/layouts/AuthLayout'
import { data } from '@/data'
import { useComptes, useDecoupage } from '@/data/hooks'
import { ETAPES, type Etape } from '@/modules/compte/auth/authInscription'
import { estEspace } from '@/modules/compte/auth/espaces'
import { chiffresDuNumero, formaterNumero, numeroValide } from '@/shared/utils/telephone'
import { NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { TitreAuth } from '@/modules/compte/auth/components/TitreAuth'
import { VerificationCode } from '@/modules/compte/auth/components/VerificationCode'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { BarreEtapes, CaseACocher, Champ, ChampMotDePasse, ChampTelephone, ChampTexte, JaugeMotDePasse, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { Lien } from '@/shared/ui/Lien'
import type { Compte, Lieu } from '@/shared/types'
import { villeDuLieu } from '@/shared/utils/geographie'
import { normaliserIdentifiant, protegerMotDePasse } from '@/shared/utils/motDePasse'
import { CIVILITES, NATIONALITES } from '@/shared/utils/personne'
import { ROUTES } from '@/shared/utils/routes'
import { champCivilite, type CiviliteSaisie } from '@/shared/utils/civilite'

const LIEU = ['region', 'departement', 'arrondissement', 'quartier'] as const

/**
 * Créer un compte (planches « Personne physique » 1 à 4) : Vous → Votre accès
 * → Code. Tout le monde commence ainsi (décision du 2026-12-14) : une école,
 * une entreprise ou un consultant crée ensuite son espace depuis son compte
 * (« Créer un espace »). Le compte est enregistré dès l'envoi du code (numéro à confirmer).
 */
export function Inscription() {
  const { t } = useTranslation('auth')
  const { t: tc } = useTranslation('common')
  const { t: tl } = useTranslation('layout')
  const comptes = useComptes()
  const [brouillon, setBrouillon] = useState<Compte | null>(null)
  const [etape, setEtape] = useState<Etape>('vous')
  const { signIn } = useSession()
  const navigate = useNavigate()
  const { arrondissements } = useDecoupage()
  const [envoi, setEnvoi] = useState(false)
  const etapes = ETAPES
  const rang = etapes.indexOf(etape)
  // Le compte en cours de création (le sien) ne compte pas comme « déjà utilisé » ; un espace n'a pas de connexion propre.
  const autres = comptes.filter((c) => c.id !== brouillon?.id && !estEspace(c))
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

  /** Le bon code est saisi : le numéro est confirmé et la personne est connectée. */
  const numeroConfirme = async () => {
    if (!brouillon) return
    const confirme = await data.update('comptes', brouillon.id, { telephoneVerifie: true })
    if (!confirme) {
      toast.error(t('inscription.errors.saveFailed'))
      return
    }
    signIn(confirme)
    toast.success(t('inscription.bienvenue', { name: confirme.prenom ?? confirme.name }))
    navigate({ href: ROUTES.accueil })
  }

  const precedente = rang > 0 ? () => setEtape(etapes[rang - 1]!) : undefined

  return (
    <CadreAuth texte={tl('authLayout.dejaCompte')}>
      <CarteAuth largeur={etape === 'code' ? 'code' : 'large'} centree={etape === 'code'}>
        {etape === 'code' && (
          <Button variant="link-muted" className="self-start" onClick={precedente}>
            <ArrowLeft aria-hidden />
            {t('inscription.back')}
          </Button>
        )}
        <BarreEtapes nombre={etapes.length} courante={rang} noms={etapes.map((e) => t(`inscription.steps.${e}`))} />
        <TitreAuth taille="inscription" titre={t(`inscription.titres.${etape}.titre`)} texte={t(`inscription.titres.${etape}.texte`)} />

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

        {/* --- Code reçu sur le téléphone (OTP) --- */}
        {etape === 'code' && <VerificationCode telephone={brouillon?.telephone ?? ''} onVerifie={numeroConfirme} />}
      </CarteAuth>
    </CadreAuth>
  )
}
