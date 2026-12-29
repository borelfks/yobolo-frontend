import { useMemo, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { aChange } from '@/shared/utils/modifications'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { FileText } from 'lucide-react'
import { parseISO } from 'date-fns'
import { data, useCollection } from '@/data'
import { ConfirmerNumero } from '@/modules/compte/auth/components/ConfirmerNumero'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ModaleSiteWeb } from '@/shared/blocs/ModaleSiteWeb'
import { useProposerSiteWeb } from '@/shared/hooks/useProposerSiteWeb'
import { useDecoupage, useDomainesActivite } from '@/data/hooks'
import { BoutonFichier, CartePro, EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { CaseACocher, Champ, ChampTelephone, ListeDeroulante, ListeMultiple, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { ChampsLieu } from '@/shared/forms/ChampsLieu'
import { CarteLieu } from '@/shared/blocs/CarteLieu'
import { PositionCarte } from '@/shared/blocs/PositionCarte'
import { ListeTelephones } from '@/shared/blocs/ListeTelephones'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Entreprise, Lieu, TailleEntreprise } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { FONCTIONS_ENTREPRISE, TAILLES_ENTREPRISE } from '@/shared/utils/emploi'
import { joindreFichier, lireFichier, TAILLE_MAX_DOCUMENT, TAILLE_MAX_PHOTO } from '@/shared/utils/fichiers'
import { villeDuLieu } from '@/shared/utils/geographie'
import { ROUTES } from '@/shared/utils/routes'
import { Lien } from '@/shared/ui/Lien'
import { chiffresDuNumero, formaterNumero, numeroValide } from '@/shared/utils/telephone'
import { LogoEntreprise } from '@/modules/emploi/espace-entreprise/components/BlocsEntreprise'
import { BandeauValidation } from '@/modules/emploi/espace-entreprise/components/BandeauValidation'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'
import { BoutonVoirFichier } from '@/shared/blocs/ApercuFichier'

const ONGLETS = ['coordonnees', 'documents'] as const
type Onglet = (typeof ONGLETS)[number] | 'infos'
const LIEU = ['region', 'departement', 'arrondissement', 'quartier'] as const

/**
 * « Profil de l'entreprise » (canevas « Entreprise › Profil ») : trois onglets
 * dans l'adresse, Informations générales (logo, présentation),
 * Coordonnées, Documents (RCCM et NIU vérifiés par YIBOLO, en lecture).
 */
export function ProfilEntreprise() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} onglets />}>
      <Profil />
    </ChargementDonnees>
  )
}

function Profil() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'profil' })
  const { t: tc } = useTranslation()
  const { tab } = useParams({ strict: false }) as { tab?: string }
  const onglet: Onglet = ONGLETS.find((o) => o === tab) ?? 'infos'
  const { entreprise } = useMonEntreprise()
  if (!entreprise) return <MessagePage type="404" />
  return (
    <div className="flex flex-col gap-2">
      <BandeauValidation entreprise={entreprise} />
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: t('titre') }]}
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button asChild variant="outline">
            <Lien to={ROUTES.entrepriseEmploi(entreprise.id)}>{t('voirPagePublique')}</Lien>
          </Button>
        }
        onglets={[
          { label: t('onglets.infos'), to: ROUTES.entreprise.profil() },
          { label: t('onglets.coordonnees'), to: ROUTES.entreprise.profil('coordonnees') },
          { label: t('onglets.documents'), to: ROUTES.entreprise.profil('documents') },
        ]}
      />
      {onglet === 'infos' && <Infos key={entreprise.id} entreprise={entreprise} />}
      {onglet === 'coordonnees' && <Coordonnees key={entreprise.id} entreprise={entreprise} />}
      {onglet === 'documents' && <Documents entreprise={entreprise} />}
    </div>
  )
}

/** Enregistre des champs de l'entreprise, avec le message habituel ; renvoie vrai si c'est enregistré. */
async function enregistrer(id: string, champs: Partial<Entreprise>, succes: string, echec: string) {
  try {
    await data.update('entreprises', id, champs)
    toast.success(succes)
    return true
  } catch (e) {
    console.error(e)
    toast.error(echec)
    return false
  }
}

function Infos({ entreprise }: { entreprise: Entreprise }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'profil' })
  const { t: tc } = useTranslation()
  // Les domaines actifs, et les siens désactivés depuis (ils restent choisis).
  const actifs = useDomainesActivite()
  const anciens = useCollection('domainesExpertise').filter((d) => entreprise.domaines.includes(d.id) && !actifs.some((a) => a.id === d.id))
  const domaines = [...actifs, ...anciens]
 const motsDomaine = useMotsClesDomaines()
  const { account } = useSession()
  // Sans site web : « Vous n’avez pas encore de site web ? » (comme pour une école).
  const site = useProposerSiteWeb(account?.id)
  const schema = useMemo(
    () =>
      z.object({
        nom: z.string().trim().min(2, t('erreurs.nom')),
        sigle: z.string().trim(),
        domaines: z.array(z.string()).min(1, t('erreurs.domaine')),
        taille: z.string(),
        anneeCreation: z.string().trim().refine((v) => v === '' || /^\d{4}$/.test(v), t('erreurs.annee')),
        siteWeb: z.string().trim(),
        description: z.string().trim().max(160, t('erreurs.description')),
        presentation: z.string().trim().max(1000, t('erreurs.presentation')),
      }),
    [t],
  )
  const depart = () => ({ nom: entreprise.nom, sigle: entreprise.sigle ?? '', domaines: entreprise.domaines, taille: entreprise.taille as string, anneeCreation: entreprise.anneeCreation ?? '', siteWeb: entreprise.siteWeb ?? '', description: entreprise.description ?? '', presentation: entreprise.presentation ?? '' })
  const { register, handleSubmit, watch, setValue, reset, formState } = useForm({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: depart() })
  const e = formState.errors
  const modifie = aChange(watch(), depart())
  // Le logo est enregistré dès qu'il est choisi.
  const changerLogo = async (f: File) => {
    if (f.size > TAILLE_MAX_PHOTO) return void toast.error(t('infos.logoTropLourd'))
    await enregistrer(entreprise.id, { logo: await lireFichier(f) }, t('enregistre'), tc('errors.save'))
  }
  const changerBanniere = async (f: File) => {
    if (f.size > TAILLE_MAX_PHOTO) return void toast.error(t('infos.banniereTropLourde'))
    await enregistrer(entreprise.id, { banniere: await lireFichier(f) }, t('enregistre'), tc('errors.save'))
  }
  return (
    <form
      noValidate
      onSubmit={(ev) =>
        void handleSubmit((v) =>
          enregistrer(
            entreprise.id,
            { nom: v.nom.trim(), sigle: v.sigle || undefined, domaines: v.domaines, taille: v.taille as TailleEntreprise, anneeCreation: v.anneeCreation || undefined, siteWeb: v.siteWeb || undefined, description: v.description || undefined, presentation: v.presentation || undefined },
            t('enregistre'),
            tc('errors.save'),
          ).then((ok) => ok && site.proposer(v.siteWeb)),
        )(ev)
      }
      className="flex flex-col gap-2"
    >
      <CartePro titre={t('infos.titre')}>
        <div className="flex flex-wrap items-center gap-4 border-b border-border pb-4">
          <LogoEntreprise entreprise={entreprise} className="size-20 text-lg" />
          <span className="flex flex-col items-start gap-2">
            <BoutonFichier label={entreprise.logo ? t('infos.changerLogo') : t('infos.ajouterLogo')} accept=".jpg,.jpeg,.png" onFichier={(f) => void changerLogo(f)} />
            <span className="text-xs text-muted-foreground">{t('infos.logoAide')}</span>
          </span>
        </div>
        <div className="flex flex-col gap-2 border-b border-border pb-4">
          {entreprise.banniere ? <img src={entreprise.banniere} alt={t('infos.banniereAlt')} className="block h-28 w-full rounded-lg object-cover sm:h-36" /> : <span aria-hidden className="block h-28 w-full rounded-lg bg-primary-tint sm:h-36" />}
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <BoutonFichier label={entreprise.banniere ? t('infos.changerBanniere') : t('infos.ajouterBanniere')} accept=".jpg,.jpeg,.png" onFichier={(f) => void changerBanniere(f)} />
            <span className="text-xs text-muted-foreground">{t('infos.banniereAide')}</span>
          </span>
        </div>
        <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Champ id="p-nom" label={t('infos.nom')} requis erreur={e.nom?.message}>
            <Input id="p-nom" aria-invalid={!!e.nom || undefined} {...register('nom')} />
          </Champ>
          <Champ id="p-sigle" label={t('infos.sigle')} facultatif>
            <Input id="p-sigle" {...register('sigle')} />
          </Champ>
        </div>
        <div className="grid items-start gap-3.5 lg:grid-cols-3">
          <Champ id="p-domaines" label={t('infos.domaine')} requis erreur={e.domaines?.message}>
            <ListeMultiple recherche={tc('formulaire.rechercherDomaine')} id="p-domaines" valeurs={watch('domaines')} onChange={(v) => setValue('domaines', v, { shouldValidate: true })} placeholder={t('infos.choisirDomaines')} invalide={!!e.domaines} options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))} />
          </Champ>
          <Champ id="p-taille" label={t('infos.taille')} requis>
            <ListeDeroulante id="p-taille" valeur={watch('taille')} onChange={(v) => setValue('taille', v)} options={TAILLES_ENTREPRISE.map((k) => ({ value: k, label: tc(`emploi.tailles.${k}`) }))} />
          </Champ>
          <Champ id="p-annee" label={t('infos.annee')} facultatif erreur={e.anneeCreation?.message}>
            <Input id="p-annee" inputMode="numeric" placeholder={t('infos.anneeExemple')} aria-invalid={!!e.anneeCreation || undefined} {...register('anneeCreation')} />
          </Champ>
        </div>
        <Champ id="p-site" label={t('infos.site')} facultatif>
          <Input id="p-site" placeholder={t('infos.siteExemple')} {...register('siteWeb')} />
        </Champ>
        <Champ id="p-description" label={t('infos.description')} facultatif aide={t('infos.descriptionAide')} erreur={e.description?.message}>
          <Input id="p-description" maxLength={160} placeholder={t('infos.descriptionExemple')} aria-invalid={!!e.description || undefined} {...register('description')} />
        </Champ>
        <Champ id="p-presentation" label={t('infos.presentation')} aide={t('infos.presentationAide')} erreur={e.presentation?.message}>
          <Textarea id="p-presentation" className="h-[130px]" maxLength={1000} placeholder={t('infos.presentationExemple')} aria-invalid={!!e.presentation || undefined} {...register('presentation')} />
        </Champ>
      </CartePro>
      <PiedFormulaire modifie={modifie}>
        <Button
          type="button"
          variant="outline"
          disabled={!modifie}
          onClick={() => reset(depart())}
        >
          {t('annuler')}
        </Button>
        <Button type="submit" loading={formState.isSubmitting} disabled={!modifie}>
          {t('enregistrer')}
        </Button>
      </PiedFormulaire>
      <ModaleSiteWeb compteId={account?.id} open={site.ouverte} onClose={site.fermer} />
    </form>
  )
}

function Coordonnees({ entreprise }: { entreprise: Entreprise }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'profil' })
  const { t: tc } = useTranslation()
  const { arrondissements } = useDecoupage()
  const schema = useMemo(
    () =>
      z.object({
        responsable: z.string().trim(),
        fonction: z.string(),
        telephone: z.string().refine(numeroValide, t('erreurs.telephone')),
        // Ses autres numéros : vides, ils ne sont pas gardés ; saisis, ils doivent être valides.
        autres: z.array(z.string().refine((v) => !v.trim() || numeroValide(v), t('erreurs.telephone'))),
        whatsapp: z.boolean(),
        email: z.email(t('erreurs.email')),
        region: z.string().min(1, tc('geographie.erreurs.region')),
        departement: z.string().min(1, tc('geographie.erreurs.departement')),
        arrondissement: z.string().min(1, tc('geographie.erreurs.arrondissement')),
        quartier: z.string().trim().min(1, tc('geographie.erreurs.quartier')),
        adresse: z.string().trim(),
      }),
    [t, tc],
  )
  const depart = () => ({
    responsable: entreprise.responsable ?? '',
    fonction: entreprise.fonction ?? '',
    telephone: chiffresDuNumero(entreprise.telephone).slice(-9),
    autres: (entreprise.autresTelephones ?? []).map((n) => chiffresDuNumero(n).slice(-9)),
    whatsapp: entreprise.whatsapp ?? false,
    email: entreprise.email,
    region: entreprise.region,
    departement: entreprise.departement ?? '',
    arrondissement: entreprise.arrondissement ?? '',
    quartier: entreprise.quartier,
    adresse: entreprise.adresse ?? '',
  })
  const { register, handleSubmit, watch, setValue, reset, formState } = useForm({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: depart() })
  const e = formState.errors
  const modifie = aChange(watch(), depart())
  const lieu: Lieu = { region: watch('region'), departement: watch('departement'), arrondissement: watch('arrondissement'), quartier: watch('quartier') }
  const autres = watch('autres')
  const [aConfirmer, setAConfirmer] = useState<ReturnType<typeof depart>>()
  const sauver = (v: ReturnType<typeof depart>) =>
    enregistrer(
            entreprise.id,
            { responsable: v.responsable || undefined, fonction: v.fonction || undefined, telephone: formaterNumero(v.telephone), autresTelephones: v.autres.filter((n) => n.trim()).map(formaterNumero), whatsapp: v.whatsapp, email: v.email.trim(), region: v.region, departement: v.departement, arrondissement: v.arrondissement, ville: villeDuLieu(v, arrondissements), quartier: v.quartier.trim(), adresse: v.adresse || undefined },
            t('enregistre'),
            tc('errors.save'),
          )
  return (
    <form
      noValidate
      onSubmit={(ev) =>
        void handleSubmit((v) => {
          // Un nouveau numéro principal : le code envoyé dessus le confirme avant l'enregistrement (2026-12-28).
          if (chiffresDuNumero(v.telephone) !== chiffresDuNumero(entreprise.telephone)) return setAConfirmer(v)
          return sauver(v)
        })(ev)
      }
      className="flex flex-col gap-2"
    >
      <CartePro titre={t('coordonnees.titre')}>
        <div className="grid items-start gap-3.5 lg:grid-cols-2">
          <Champ id="c-responsable" label={t('coordonnees.responsable')}>
            <Input id="c-responsable" {...register('responsable')} />
          </Champ>
          <Champ id="c-fonction" label={t('coordonnees.fonction')}>
            <ListeDeroulante id="c-fonction" valeur={watch('fonction')} onChange={(v) => setValue('fonction', v)} placeholder={t('coordonnees.choisirFonction')} options={FONCTIONS_ENTREPRISE.map((f) => ({ value: f, label: tc(`emploi.fonctions.${f}`) }))} />
          </Champ>
          <Champ id="c-telephone" label={t('coordonnees.telephone')} requis erreur={e.telephone?.message}>
            <ChampTelephone id="c-telephone" taille="md" aria-invalid={!!e.telephone || undefined} {...register('telephone')} />
            <CaseACocher className="mt-1" label={t('coordonnees.whatsapp')} checked={watch('whatsapp')} onCheckedChange={(v) => setValue('whatsapp', v === true)} />
          </Champ>
          <Champ id="c-email" label={t('coordonnees.email')} requis erreur={e.email?.message}>
            <Input id="c-email" type="email" aria-invalid={!!e.email || undefined} {...register('email')} />
          </Champ>
        </div>
        {/* Plusieurs numéros (2026-12-15) : le bloc commun à l'école et à l'entreprise. */}
        <ListeTelephones id="c-autres" valeurs={autres} onChange={(v) => setValue('autres', v, { shouldValidate: formState.isSubmitted })} erreurs={autres.map((_, i) => e.autres?.[i]?.message)} />
        <ChampsLieu
          titre={t('coordonnees.lieu')}
          valeur={lieu}
          onChange={(l) => {
            for (const k of LIEU) setValue(k, l[k], { shouldValidate: formState.isSubmitted })
          }}
          erreurs={{ region: e.region?.message, departement: e.departement?.message, arrondissement: e.arrondissement?.message, quartier: e.quartier?.message }}
        />
        <Champ id="c-adresse" label={t('coordonnees.adresse')}>
          <Input id="c-adresse" placeholder={t('coordonnees.adresseExemple')} {...register('adresse')} />
        </Champ>
      </CartePro>
      {/* La carte, comme pour une école : la position exacte (ma position actuelle ou un lien Google Maps), sinon le quartier. */}
      <CartePro titre={t('coordonnees.carte')}>
        <div className="grid items-start gap-3.5 lg:grid-cols-2">
          <CarteLieu quartier={entreprise.quartier} ville={entreprise.ville} position={entreprise.position} lieu={`${entreprise.sigle || entreprise.nom}, ${entreprise.quartier}, ${entreprise.ville}`} />
          <PositionCarte genre="entreprise" position={entreprise.position} quartier={entreprise.quartier} onEnregistrer={(position) => data.update('entreprises', entreprise.id, { position })} />
        </div>
      </CartePro>
      <ConfirmerNumero
        telephone={aConfirmer ? formaterNumero(aConfirmer.telephone) : undefined}
        onFermer={() => setAConfirmer(undefined)}
        onVerifie={async () => {
          if (aConfirmer) await sauver(aConfirmer)
          setAConfirmer(undefined)
        }}
      />
      <PiedFormulaire modifie={modifie}>
        <Button type="button" variant="outline" disabled={!modifie} onClick={() => reset(depart())}>
          {t('annuler')}
        </Button>
        <Button type="submit" loading={formState.isSubmitting} disabled={!modifie}>
          {t('enregistrer')}
        </Button>
      </PiedFormulaire>
    </form>
  )
}

/**
 * Documents : les quatre pièces que YIBOLO vérifie (registre du commerce,
 * identifiant fiscal, justificatif d'adresse, pièce d'identité du représentant
 * légal). Une pièce qui manque se joint, une pièce se remplace ; enregistrée
 * tout de suite. Une entreprise refusée qui envoie une pièce repart « En attente ».
 */
function Documents({ entreprise }: { entreprise: Entreprise }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'profil.documents' })
  const { t: tc } = useTranslation()
  const fichiers = useCollection('fichiers')
  const joindre = async (champ: 'rccmFichierId' | 'niuFichierId' | 'adresseFichierId' | 'representantFichierId', f: File) => {
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(tc('accords.erreurs.tropLourd'))
    const refusee = entreprise.statut === 'Refusée'
    const fichier = await joindreFichier(f)
    await enregistrer(entreprise.id, { [champ]: fichier.id, ...(refusee ? { statut: 'En attente' as const, motifRefus: undefined } : {}) }, refusee ? t('renvoyee') : t('jointe'), tc('errors.save'))
  }
  const piece = (nom: string, detail: string, champ: 'rccmFichierId' | 'niuFichierId' | 'adresseFichierId' | 'representantFichierId') => {
    const f = fichiers.find((x) => x.id === entreprise[champ])
    return (
      <li className="flex flex-wrap items-center gap-3 border-t border-border py-3.5">
        <FileText className="size-5 shrink-0 text-primary" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="text-ui text-foreground">{nom}</b>
          <span className="text-meta text-muted-foreground">{f ? `${detail} · ${f.nom}` : detail}</span>
        </span>
        {f ? (
          <BoutonVoirFichier fichier={f}>{t('voir')}</BoutonVoirFichier>
        ) : (
          <span className="text-meta text-muted-foreground">{t('absent')}</span>
        )}
        <BoutonFichier label={f ? t('remplacer') : t('joindre')} accept=".pdf,.jpg,.jpeg,.png" onFichier={(x) => void joindre(champ, x)} />
      </li>
    )
  }
  return (
    <CartePro titre={t('titre')} description={t('texte')}>
      <ul>
        {piece(tc('emploi.pieces.noms.rccm'), t('rccmDetail', { numero: entreprise.rccm, date: formaterDate(parseISO(entreprise.dateRccm), 'longue') }), 'rccmFichierId')}
        {piece(tc('emploi.pieces.noms.niu'), entreprise.niu, 'niuFichierId')}
        {/* Les deux autres pièces vérifiées par YIBOLO (images du client, 2026-12-15). */}
        {piece(tc('emploi.pieces.noms.adresse'), t('adresseDetail'), 'adresseFichierId')}
        {piece(tc('emploi.pieces.noms.representant'), t('representantDetail'), 'representantFichierId')}
      </ul>
    </CartePro>
  )
}
