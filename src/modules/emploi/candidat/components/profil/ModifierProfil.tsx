import { useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowRight, Briefcase, Building2, CalendarClock, CalendarDays, CircleCheck, Eye, FileText, GraduationCap, Globe, Info, Layers, Lightbulb, ListChecks, Lock, Mail, MapPin, MessageSquareText, Plus, ShieldCheck, Sparkles, Target, UserRound, X, type LucideIcon } from 'lucide-react'
import { data, useCollection } from '@/data'
import { useComptes, useDomainesActivite, useNomenclature, useRegions, useVillesDuDecoupage } from '@/data/hooks'
import { ConfirmerNumero } from '@/modules/compte/auth/components/ConfirmerNumero'
import { enregistrerProfil, piecesDuParcours, sansJustificatifDe } from '@/modules/emploi/candidat/candidatProfil'
import { RubriqueProfil } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { CarteParcours, EtatJustificatif, MentionPiece, SectionParcours } from '@/modules/emploi/candidat/components/profil/ParcoursProfil'
import { FenetreProjet } from '@/modules/emploi/candidat/components/profil/FenetreProjet'
import { AsideProfil, EnTeteProfilCandidat, GroupeChamps, LigneReglage, OngletsFormulaire, type OngletProfil } from '@/modules/emploi/candidat/components/profil/CadreModifierProfil'
import { FenetreExperience } from '@/modules/emploi/candidat/components/profil/FenetreExperience'
import { FenetreFormation } from '@/modules/emploi/candidat/components/profil/FenetreFormation'
import { EnTeteDossier } from '@/modules/emploi/candidat/components/dossier/EnTeteDossier'
import { Carte } from '@/shared/blocs/Fiche'
import { CadrePhoto } from '@/shared/blocs/CadrePhoto'
import { CaseACocher, Champ, ChampTelephone, Encadre, ListeDeroulante, ListeEtiquettes, ListeMultiple, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useMotsClesFilieres } from '@/shared/hooks/useMotsClesFilieres'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Badge } from '@/shared/shadcn/badge'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { RadioGroup, RadioGroupItem } from '@/shared/shadcn/radio-group'
import { Switch } from '@/shared/shadcn/switch'
import { Lien } from '@/shared/ui/Lien'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Compte, DiplomePro, ExperiencePro, JustificatifPro, NiveauLangue, ProfilPro, ProjetPro } from '@/shared/types'
import { CONTRATS, DISPONIBILITES, MODES_TRAVAIL, NIVEAUX_LANGUE } from '@/shared/utils/emploi'
import { allerALErreur } from '@/shared/utils/erreurs'
import { aChange } from '@/shared/utils/modifications'
import { normaliserIdentifiant } from '@/shared/utils/motDePasse'
import { actifsDansLOrdre } from '@/shared/utils/referentiels'
import { cn } from '@/shared/utils/cn'
import { ROUTES } from '@/shared/utils/routes'
import { chiffresDuNumero, formaterNumero, numeroValide } from '@/shared/utils/telephone'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

/** Les onglets de la modification, dans l'ordre des images du client. */
const ONGLETS: { cle: OngletProfil; icone: LucideIcon }[] = [
  { cle: 'infos', icone: UserRound },
  { cle: 'projet', icone: Briefcase },
  { cle: 'parcours', icone: Layers },
  { cle: 'visibilite', icone: Eye },
]
/**
 * Les champs de chaque onglet : « Enregistrer et continuer » n'enregistre que ceux de l'onglet ouvert (demande du
 * 2026-12-30) ; la photo de l'en-tête va avec chacun. La visibilité s'enregistre seule, tout de suite.
 */
const CHAMPS_ONGLET = {
  infos: ['photo', 'prenom', 'nom', 'naissance', 'telephone', 'whatsapp', 'email', 'pays', 'region', 'ville', 'metiers', 'filiere', 'competences', 'langues', 'niveaux', 'cemac', 'villes', 'contrats', 'visible'],
  projet: ['photo', 'contrats', 'metiers', 'filiere', 'domaine', 'pays', 'region', 'ville', 'cemac', 'villes', 'disponibilite', 'modes', 'apropos'],
  parcours: ['photo', 'diplomes', 'experiences', 'projets', 'justificatifs', 'langues', 'niveaux'],
  visibilite: [],
} as const satisfies Record<OngletProfil, readonly string[]>
/** Les pièces vérifiées montrées dans « Informations personnelles » : la pièce d'identité seule (« Diplôme(s) » retiré le 2026-12-30). */
const PIECES_VERIFIEES = ['identite'] as const

/** La visibilité d'un profil qui n'en a pas encore. */
const VISIBILITE_DEFAUT = { profil: true, salaire: false, ageNationalite: false, whatsapp: true }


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
 * est confirmé par un code ; seul un nouveau document remet un profil validé en vérification.
 * `creation` : le même formulaire sert d'étape 1 du dossier (« Créer mon profil
 * candidat », demande du 2026-12-28 : « à la création, les champs se présentent
 * comme lors de la modification ») : les étapes en haut, « Enregistrer le
 * brouillon » et « Enregistrer et continuer » (vers les justificatifs) en bas.
 */
export function ModifierProfil({ compte, profil, creation = false }: { compte: Compte; profil?: ProfilPro; creation?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.modifier' })
  const { t: td } = useTranslation('candidat', { keyPrefix: 'dossier' })
  const { t: tp } = useTranslation('candidat', { keyPrefix: 'profilPro' })
  const { t: te } = useTranslation('candidat', { keyPrefix: 'profilPro.edition' })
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
    disponibilite: profil?.disponibilite ?? '',
    competences: profil?.competences ?? [],
    apropos: profil?.apropos ?? '',
    cemac: profil?.mobiliteCemac ?? false,
    villes: profil?.villes ?? [],
    langues: (profil?.langues ?? []).map((l) => l.langue),
    // Le niveau de chaque langue (onglet « Parcours et langues », 2026-12-29).
    niveaux: Object.fromEntries((profil?.langues ?? []).map((l) => [l.langue, l.niveau])) as Record<string, NiveauLangue>,
    modes: [...(profil?.modes ?? [])] as string[],
    // La visibilité (onglet « Visibilité »), enregistrée avec le reste du formulaire.
    visible: profil?.visibilite.profil ?? true,
    voirCv: profil?.visibilite.cv !== false,
    coordonnees: profil?.visibilite.coordonnees !== false,
    suggere: profil?.visibilite.suggere !== false,
    // Le parcours : en attente jusqu'à « Enregistrer », comme le reste du formulaire.
    diplomes: profil?.diplomes ?? [],
    experiences: profil?.experiences ?? [],
    projets: profil?.projets ?? [],
    // Les justificatifs joints en ajoutant une formation ou une expérience, en attente comme le reste.
    justificatifs: profil?.justificatifs ?? [],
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
        disponibilite: z.string().min(1, t('erreurs.disponibilite')),
        competences: z.array(z.string()),
        // Facultatif (demande du 2026-12-30).
        apropos: z.string(),
        cemac: z.boolean(),
        villes: z.array(z.string()),
        langues: z.array(z.string()),
        niveaux: z.record(z.string(), z.custom<NiveauLangue>()),
        modes: z.array(z.string()),
        visible: z.boolean(),
        voirCv: z.boolean(),
        coordonnees: z.boolean(),
        suggere: z.boolean(),
        diplomes: z.array(z.custom<DiplomePro>()),
        experiences: z.array(z.custom<ExperiencePro>()),
        projets: z.array(z.custom<ProjetPro>()),
        justificatifs: z.array(z.custom<JustificatifPro>()),
      }),
    [t],
  )
  const { register, handleSubmit, watch, setValue, setError, formState, reset, getValues, trigger } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: depart })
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
  const [projet, setProjet] = useState<{ projet?: ProjetPro } | null>(null)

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
      disponibilite: DISPONIBILITES.find((x) => x === v.disponibilite) ?? profil?.disponibilite ?? 'immediate',
      competences: v.competences,
      apropos: v.apropos.trim(),
      pays: v.pays,
      ville: v.ville,
      mobiliteCemac: v.cemac,
      villes: v.villes,
      diplomes: v.diplomes,
      experiences: v.experiences,
      projets: v.projets,
      justificatifs: v.justificatifs,
      // Le niveau choisi ; sinon celui déjà enregistré ; une nouvelle langue est « courant ».
      langues: v.langues.map((l) => ({ langue: l, niveau: v.niveaux[l] ?? anciennes.find((x) => x.langue === l)?.niveau ?? 'courant' })),
      modes: MODES_TRAVAIL.filter((m) => v.modes.includes(m)),
      visibilite: { ...(profil?.visibilite ?? VISIBILITE_DEFAUT), profil: v.visible, cv: v.voirCv, coordonnees: v.coordonnees, suggere: v.suggere },
    })
  }

  /** Après l'enregistrement : l'onglet suivant (« Enregistrer et continuer »), sinon l'aperçu du profil. */
  const apres = (revalide: boolean, suivant?: OngletProfil) => {
    // À la création (étape 1 du dossier) : les justificatifs ; sinon, l'aperçu du profil.
    if (creation) return void navigate({ href: ROUTES.profilPro('justificatifs'), ignoreBlocker: true })
    toast.success(t('enregistre'), revalide ? { description: t('revalider') } : undefined)
    if (suivant) return allerA(suivant)
    void navigate({ href: ROUTES.profilPro(), ignoreBlocker: true })
  }
  /**
   * L'onglet « Visibilité » s'enregistre tout de suite, sans bouton (demande du 2026-12-30) : seulement la
   * visibilité ; ce qui attend dans les autres onglets reste en attente.
   */
  type CleVisibilite = 'visible' | 'voirCv' | 'coordonnees' | 'suggere'
  const sauverVisibilite = async (cle: CleVisibilite, valeur: boolean) => {
    setValue(cle, valeur)
    const v = { ...getValues(), [cle]: valeur }
    try {
      await enregistrerProfil(compte.id, profil, { visibilite: { ...(profil?.visibilite ?? VISIBILITE_DEFAUT), profil: v.visible, cv: v.voirCv, coordonnees: v.coordonnees, suggere: v.suggere } })
      toast.success(tp('confidentialite.enregistre'), { id: 'visibilite' })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  // L'onglet suivant, gardé pendant la confirmation d'un nouveau numéro.
  const suiteRef = useRef<OngletProfil | undefined>(undefined)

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

  const basculer = (cle: 'contrats' | 'langues' | 'modes', valeur: string, oui: boolean) => setValue(cle, oui ? [...watch(cle), valeur] : watch(cle).filter((x) => x !== valeur), choix)

  // Les onglets de la modification (images du client, 2026-12-29) ; `?onglet=visibilite` ouvre la visibilité.
  const [recherche] = useParametresRecherche()
  const [ajoutLangue, setAjoutLangue] = useState(false)
  const [nouvelleLangue, setNouvelleLangue] = useState('')
  // « Autres villes du … » : coché quand des villes souhaitées sont déjà enregistrées.
  const [autresVilles, setAutresVilles] = useState(depart.villes.length > 0)
  const [ongletActif, setOnglet] = useState<OngletProfil>(() => ONGLETS.find((o) => o.cle === recherche.get('onglet'))?.cle ?? 'infos')
  // « Enregistrer et continuer » mène à l'onglet suivant ; le dernier enregistre et revient à l'aperçu (demande du 2026-12-30).
  const ongletSuivant = creation ? undefined : ONGLETS[ONGLETS.findIndex((o) => o.cle === ongletActif) + 1]?.cle
  const allerA = (o: OngletProfil) => {
    setOnglet(o)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const photoVue = watch('photo') || compte.avatar || undefined
  const lieuVu = [watch('ville'), watch('region'), watch('pays')].filter(Boolean).join(', ')
  /** L'état d'une pièce du dossier : vérifiée par YIBOLO, envoyée, ou à ajouter. */
  const etatPiece = (c: (typeof PIECES_VERIFIEES)[number]) => {
    const docs = (profil?.justificatifs ?? []).filter((j) => j.categorie === c)
    return docs.length === 0 ? 'manquant' : docs.every((j) => j.verifie) ? 'verifie' : 'envoye'
  }

  /* Les groupes de champs, les mêmes à la création (rubriques) et à la modification (onglets). */
  // « Vérifié » à côté du libellé, seulement quand c'est vrai (image du client, 2026-12-30) : le nom, quand la pièce
  // d'identité est vérifiée par YIBOLO et le nom inchangé ; le téléphone, confirmé par son code et inchangé.
  const verifie = <Badge variant="green" className="gap-1"><CircleCheck className="size-3.5" aria-hidden />{te('pieces.etats.verifie')}</Badge>
  const nomVerifie = !creation && etatPiece('identite') === 'verifie' && watch('prenom') === depart.prenom && watch('nom') === depart.nom
  const telephoneVerifie = !creation && !!compte.telephoneVerifie && chiffresDuNumero(watch('telephone')) === chiffresDuNumero(compte.telephone)
  // L'identité (prénom, nom, naissance) et le contact (téléphone, e-mail) : l'un sous l'autre à la création ;
  // à la modification, l'identité à côté des pièces vérifiées, le contact dessous (image du client).
  const noms = (
    <div className={creation ? 'grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3' : 'grid min-w-0 gap-3.5 sm:grid-cols-2'}>
      <Champ id="mp-prenom" label={t('prenom')} requis erreur={e.prenom?.message} action={nomVerifie ? verifie : undefined}>
        <Input id="mp-prenom" autoComplete="given-name" aria-invalid={!!e.prenom || undefined} {...register('prenom')} />
      </Champ>
      <Champ id="mp-nom" label={t('nom')} requis erreur={e.nom?.message} action={nomVerifie ? verifie : undefined}>
        <Input id="mp-nom" autoComplete="family-name" aria-invalid={!!e.nom || undefined} {...register('nom')} />
      </Champ>
      <Champ id="mp-naissance" label={t('naissance')} facultatif>
        <Input id="mp-naissance" type="date" {...register('naissance')} />
      </Champ>
    </div>
  )
  const contact = (
    <div className="grid gap-3.5 sm:grid-cols-2">
      <Champ id="mp-telephone" label={t('telephone')} requis aide={t('telephoneAide')} erreur={e.telephone?.message} action={telephoneVerifie ? verifie : undefined}>
        <ChampTelephone id="mp-telephone" taille="md" autoComplete="tel" aria-invalid={!!e.telephone || undefined} {...register('telephone')} />
        <CaseACocher label={tc('formulaire.whatsapp')} checked={watch('whatsapp')} onCheckedChange={(x) => setValue('whatsapp', x === true, { shouldDirty: true })} className="mt-1 text-meta" />
      </Champ>
      <Champ id="mp-email" label={t('email')} requis erreur={e.email?.message}>
        <Input id="mp-email" type="email" autoComplete="email" aria-invalid={!!e.email || undefined} {...register('email')} />
      </Champ>
    </div>
  )
  const identite = (
    <div className="flex min-w-0 flex-1 flex-col gap-3.5">
      {noms}
      {contact}
    </div>
  )
  const lieu = (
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
  )
  // La mobilité, comme l'image du client (2026-12-30) : en plus de la ville choisie, « Autres villes du Cameroun »
  // (qui ouvre la liste des villes souhaitées, celles du pays choisi) et « Autres pays de la CEMAC ».
  const villesDuPays = toutesVilles.filter((v) => regions.some((r) => r.nom === v.groupe && (!pays || r.pays === pays)) && v.value !== watch('ville'))
  const mobilite = (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-bold text-foreground">
        {t('mobiliteGeo')} <span className="font-normal text-muted-foreground">{t('mobiliteGeoAide')}</span>
      </legend>
      <div className="flex flex-wrap gap-x-8 gap-y-2">
        <CaseACocher
          label={pays ? t('autresVilles', { pays }) : t('autresVillesPays')}
          checked={autresVilles}
          onCheckedChange={(x) => {
            setAutresVilles(x === true)
            if (x !== true) setValue('villes', [], choix)
          }}
        />
        <CaseACocher label={t('autresPaysCemac')} checked={watch('cemac')} onCheckedChange={(x) => setValue('cemac', x === true, choix)} />
      </div>
      <p className="-mt-1 text-xs text-muted-foreground">{t('cemacPays')}</p>
      {autresVilles && (
        <Champ id="mp-villes" label={t('villes')} aide={t('villesAide')}>
          <ListeMultiple id="mp-villes" valeurs={watch('villes')} onChange={(v) => setValue('villes', v, choix)} placeholder={t('villesPlaceholder')} recherche={t('villeRecherche')} options={villesDuPays} />
        </Champ>
      )}
    </fieldset>
  )
  const metiers = (
    // « Métier cible » dans « Ciblage de mon projet » (demande du 2026-12-30) ; « Métier recherché » à la création.
    <Champ id="mp-metier" label={creation ? t('metier') : te('metierCible')} requis aide={t('metierAide')} erreur={e.metiers?.message}>
      <ListeEtiquettes id="mp-metier" valeurs={watch('metiers')} onChange={(v) => setValue('metiers', v, choix)} placeholder={t('metierPlaceholder')} invalide={!!e.metiers} />
    </Champ>
  )
  // Le libellé se voit à la création et dans « Informations personnelles » ; caché sous le titre « Types d’opportunités recherchées ».
  const champTypes = (libelle: boolean) => (
    <fieldset id="mp-contrats" className="flex flex-col gap-2" aria-invalid={!!e.contrats || undefined}>
      <legend className={libelle ? 'mb-2 text-sm font-bold text-foreground' : 'sr-only'}>
        {t('types')} <span className="text-destructive">*</span>
      </legend>
      {/* Sur une seule ligne, aussi sur téléphone (demande du 2026-12-30) : des cases serrées, « Contrat d’apprentissage » en entier sur deux lignes. */}
      <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-1.5 max-[389px]:gap-1 sm:grid-cols-3 sm:gap-2">
        {CONTRATS.map((c) => (
          <CaseACocher
            key={c}
            label={tc(`emploi.contrats.${c}`)}
            className="min-w-0 items-center rounded-md border border-border px-2.5 py-3 max-sm:gap-2 max-sm:leading-tight max-[389px]:gap-1.5 max-[389px]:px-1.5 sm:px-3.5 has-[[data-state=checked]]:border-success has-[[data-state=checked]]:bg-success-soft"
            checked={watch('contrats').includes(c)}
            onCheckedChange={(x) => basculer('contrats', c, x === true)}
          />
        ))}
      </div>
      {e.contrats?.message && <p className="text-xs font-semibold text-destructive">{e.contrats.message}</p>}
    </fieldset>
  )
  const champDomaine = (
    <Champ id="mp-domaine" label={t('domaine')} requis erreur={e.domaine?.message}>
        <ListeDeroulante id="mp-domaine" valeur={watch('domaine')} onChange={(v) => setValue('domaine', v, choix)} placeholder={t('domainePlaceholder')} invalide={!!e.domaine} recherche={tc('formulaire.rechercherDomaine')} options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))} />
      </Champ>
  )
  const champFiliere = (
    <Champ id="mp-filiere" label={t('filiere')} requis erreur={e.filiere?.message}>
        <ListeDeroulante id="mp-filiere" valeur={watch('filiere')} onChange={(v) => setValue('filiere', v, choix)} placeholder={t('filierePlaceholder')} invalide={!!e.filiere} recherche={tc('formulaire.rechercherFiliere')} options={filieres.map((f) => ({ value: f.id, label: f.nom, motsCles: motsCles(f.id) }))} />
      </Champ>
  )
  // À la création, le domaine puis la filière ; dans l'onglet « Projet professionnel », la filière d'abord (demande du 2026-12-30).
  const ciblage = (
    <>
      {creation ? champDomaine : champFiliere}
      {creation ? champFiliere : champDomaine}
    </>
  )
  const disponibilite = (
    <Champ id="mp-disponibilite" label={t('disponibilite')} requis erreur={e.disponibilite?.message}>
      <ListeDeroulante id="mp-disponibilite" valeur={watch('disponibilite')} onChange={(v) => setValue('disponibilite', v, choix)} placeholder={t('choisir')} invalide={!!e.disponibilite} options={DISPONIBILITES.map((d) => ({ value: d, label: tc(`emploi.disponibilites.${d}`) }))} />
    </Champ>
  )
  const presentation = (
    // « Précisions » dans l'onglet « Projet professionnel » (demande du 2026-12-30) ; « Présentation » à la création.
    <Champ id="mp-apropos" label={creation ? t('apropos') : te('precisions')} facultatif aide={t('aproposAide')}>
      <Textarea id="mp-apropos" rows={3} maxLength={600} placeholder={creation ? t('aproposPlaceholder') : te('precisionsPlaceholder')} {...register('apropos')} />
    </Champ>
  )
  // Le parcours, comme l'image du client (2026-12-30) : des cartes par formation, expérience (stage, contrat
  // d'apprentissage) et projet ; le justificatif d'une formation ou d'une expérience se joint en l'ajoutant.
  const justifs = watch('justificatifs')
  const annees = (x: ExperiencePro) => [x.debut.slice(0, 4), x.fin ? x.fin.slice(0, 4) : te('parcours.aujourdhui')].filter((a, k, l) => k === 0 || a !== l[0]).join(' – ')
  const parcours = (
    <div className="flex flex-col gap-4">
      <SectionParcours niveau={creation ? 3 : 2} icone={GraduationCap} titre={te('parcours.formations')} ajouter={tp('ajouterFormation')} onAjouter={() => setFormation({})}>
        {watch('diplomes').map((d) => (
          <CarteParcours
            key={d.id}
            icone={GraduationCap}
            titre={d.etablissement || d.intitule}
            sousTitre={d.etablissement ? d.intitule : undefined}
            infos={[
              <span key="annee" className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4 shrink-0" aria-hidden />
                {d.annee}
              </span>,
              <EtatJustificatif key="justificatif" libelle={d.type === 'certification' ? te('parcours.certificat') : te('parcours.diplome')} pieces={piecesDuParcours(justifs, d.id, d.type === 'certification' ? 'certificat' : 'diplome')} />,
            ]}
            onModifier={() => setFormation({ diplome: d })}
            onSupprimer={() => {
              setValue('diplomes', watch('diplomes').filter((x) => x.id !== d.id), { shouldDirty: true })
              setValue('justificatifs', sansJustificatifDe(watch('justificatifs'), d.id), { shouldDirty: true })
            }}
          />
        ))}
      </SectionParcours>
      <SectionParcours niveau={creation ? 3 : 2} icone={Briefcase} titre={te('parcours.experiences')} ajouter={tp('ajouterExperience')} onAjouter={() => setExperience({})}>
        {watch('experiences').map((x) => (
          <CarteParcours
            key={x.id}
            icone={Briefcase}
            titre={x.poste}
            etiquette={x.contrat ? tc(`emploi.contrats.${x.contrat}`) : undefined}
            infos={[
              <span key="entreprise" className="inline-flex items-center gap-1.5">
                <Building2 className="size-4 shrink-0" aria-hidden />
                {x.entreprise}
              </span>,
              <span key="ville" className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 shrink-0" aria-hidden />
                {x.ville}
              </span>,
              <span key="annees" className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4 shrink-0" aria-hidden />
                {annees(x)}
              </span>,
            ]}
            onModifier={() => setExperience({ experience: x })}
            onSupprimer={() => {
              setValue('experiences', watch('experiences').filter((y) => y.id !== x.id), { shouldDirty: true })
              setValue('justificatifs', sansJustificatifDe(watch('justificatifs'), x.id), { shouldDirty: true })
            }}
          >
            {x.description && (
              <span className="mt-1 flex flex-col gap-1">
                <b className="text-meta text-foreground">{te('parcours.taches')}</b>
                <span className="rounded-md border border-border px-2.5 py-1.5 text-meta whitespace-pre-line text-foreground-soft">{x.description}</span>
              </span>
            )}
            <MentionPiece pieces={piecesDuParcours(justifs, x.id)} />
          </CarteParcours>
        ))}
      </SectionParcours>
      {/* « Expériences pratiques et projets », un seul bouton « Ajouter un projet », sans choix de type (comme l'image du client, 2026-12-30). */}
      <SectionParcours
        niveau={creation ? 3 : 2}
        icone={Lightbulb}
        titre={te('parcours.projetsTitre')}
        aide={te('parcours.projetsAide')}
        ajouter={te('parcours.ajouterProjet')}
        onAjouter={() => setProjet({})}
      >
        {watch('projets').map((x) => (
          <CarteParcours key={x.id} icone={Lightbulb} titre={x.titre} sousTitre={x.description} infos={[]} onModifier={() => setProjet({ projet: x })} onSupprimer={() => {
            setValue('projets', watch('projets').filter((y) => y.id !== x.id), { shouldDirty: true })
            setValue('justificatifs', sansJustificatifDe(watch('justificatifs'), x.id), { shouldDirty: true })
          }}>
            <MentionPiece pieces={piecesDuParcours(justifs, x.id)} />
          </CarteParcours>
        ))}
      </SectionParcours>
    </div>
  )
  const competences = (
    <Champ id="mp-competences" label={t('competences')} facultatif aide={t('competencesAide')}>
      <ListeEtiquettes id="mp-competences" valeurs={watch('competences')} onChange={(v) => setValue('competences', v, choix)} placeholder={t('competencesPlaceholder')} />
    </Champ>
  )
  // Les langues, chacune avec son niveau, et « Ajouter une langue (optionnel) », que la personne écrit
  // (image du client, 2026-12-30 ; avant : le français et l'anglais seulement).
  const ajouterLangue = () => {
    const l = nouvelleLangue.trim().replace(/\s+/g, ' ')
    if (l && !watch('langues').some((x) => x.toLowerCase() === l.toLowerCase())) basculer('langues', l.charAt(0).toUpperCase() + l.slice(1), true)
    setNouvelleLangue('')
    setAjoutLangue(false)
  }
  // `etroit` : dans une demi-colonne (« Préférences professionnelles ») : la langue, son niveau et la croix sur une ligne.
  const champLangues = (libelle: boolean, etroit = false) => (
    <fieldset className="flex flex-col gap-2.5">
      <legend className={libelle ? 'mb-2 text-sm font-bold text-foreground' : 'sr-only'}>{t('langues')}</legend>
      {watch('langues').map((l) => (
        <div key={l} className={etroit ? 'grid grid-cols-[minmax(0,96px)_minmax(0,1fr)_auto] items-center gap-2 lg:grid-cols-[minmax(0,72px)_minmax(0,1fr)_auto]' : 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[140px_minmax(0,240px)_auto]'}>
          <b className={cn('text-sm [overflow-wrap:anywhere] text-foreground', !etroit && 'max-sm:col-span-2')}>{l}</b>
          <ListeDeroulante
            id={`mp-niveau-${l}`}
            valeur={watch('niveaux')[l] ?? ''}
            onChange={(v) => setValue('niveaux', { ...watch('niveaux'), [l]: NIVEAUX_LANGUE.find((n) => n === v) ?? 'courant' }, choix)}
            placeholder={te('niveau')}
            options={NIVEAUX_LANGUE.map((n) => ({ value: n, label: tc(`emploi.niveauxLangue.${n}`) }))}
          />
          <Button type="button" variant="ghost" size="icon" className={etroit ? 'lg:size-8' : undefined} aria-label={te('retirerLangue', { langue: l })} onClick={() => basculer('langues', l, false)}>
            <X aria-hidden />
          </Button>
        </div>
      ))}
      {ajoutLangue ? (
        // La personne écrit elle-même la langue (demande du 2026-12-30) ; Entrée ou « Ajouter » l'ajoute.
        <div className="flex gap-2 sm:max-w-[420px]">
          <Input
            id="mp-nouvelle-langue"
            autoFocus
            aria-label={te('nouvelleLangue')}
            placeholder={te('nouvelleLangueExemple')}
            value={nouvelleLangue}
            onChange={(ev) => setNouvelleLangue(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter') {
                ev.preventDefault()
                ajouterLangue()
              }
            }}
          />
          <Button type="button" variant="outline" className="bg-card" onClick={ajouterLangue}>
            {te('ajouter')}
          </Button>
        </div>
      ) : (
        <Button type="button" variant="outline" size="md" className="self-start bg-card" onClick={() => setAjoutLangue(true)}>
          <Plus aria-hidden />
          {te('ajouterLangue')}
        </Button>
      )}
      <p className="text-xs text-muted-foreground">{te('niveauxPossibles', { niveaux: NIVEAUX_LANGUE.map((n) => tc(`emploi.niveauxLangue.${n}`)).join(', ') })}</p>
    </fieldset>
  )

  /** Vérifie l'e-mail et le numéro, puis enregistre (un nouveau numéro attend son code). */
  const envoyer = async (v: Valeurs) => {
    const autres = comptes.filter((c) => c.id !== compte.id)
    if (autres.some((c) => normaliserIdentifiant(c.identifiant) === normaliserIdentifiant(v.email.trim()))) return setError('email', { message: t('erreurs.emailPris') })
    if (chiffresDuNumero(v.telephone) !== chiffresDuNumero(compte.telephone)) {
      if (autres.some((c) => chiffresDuNumero(c.telephone) === chiffresDuNumero(v.telephone))) return setError('telephone', { message: t('erreurs.telephonePris') })
      // Un nouveau numéro : le code envoyé dessus le confirme avant l'enregistrement.
      suiteRef.current = ongletSuivant
      return setAConfirmer(v)
    }
    try {
      const { revalide } = await sauver(v)
      apres(revalide, ongletSuivant)
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  // À la création : tout le formulaire.
  const enregistrer = handleSubmit(envoyer, () => allerALErreur())

  // À la modification : seulement l'onglet ouvert ; ce qui attend dans les autres onglets reste en attente.
  const champsOnglet: readonly (keyof Valeurs)[] = CHAMPS_ONGLET[ongletActif]
  const tranche = (v: Valeurs) => Object.fromEntries(champsOnglet.map((c) => [c, v[c]]))
  const modifieOnglet = aChange(tranche(watch()), tranche(depart))
  const [enCours, setEnCours] = useState(false)
  // Changer d'onglet avec des modifications non enregistrées demande confirmation (demande du 2026-12-30).
  const [ongletDemande, setOngletDemande] = useState<OngletProfil | null>(null)
  const changerOnglet = (o: OngletProfil) => (o === ongletActif ? undefined : modifieOnglet ? setOngletDemande(o) : setOnglet(o))
  /** « Quitter sans enregistrer » : les champs de l'onglet reviennent à ce qui est enregistré. */
  const abandonnerOnglet = () => {
    for (const c of champsOnglet) setValue(c, depart[c])
    if (champsOnglet.includes('villes')) setAutresVilles(depart.villes.length > 0)
    if (ongletDemande) setOnglet(ongletDemande)
    setOngletDemande(null)
  }
  const enregistrerOnglet = async () => {
    if (!modifieOnglet || enCours) return
    setEnCours(true)
    try {
      if (!(await trigger([...champsOnglet]))) return void window.setTimeout(() => allerALErreur(), 50)
      // Les champs de l'onglet ; les autres tels qu'ils sont enregistrés.
      await envoyer({ ...depart, ...tranche(getValues()) })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        if (creation) return void enregistrer(ev)
        ev.preventDefault()
        void enregistrerOnglet()
      }}
      className="flex flex-col gap-2 lg:gap-4">
      {creation ? (
        <>
          {/* La création : l'étape 1 du dossier, avec ses trois étapes en haut, et les rubriques l'une sous l'autre. */}
          <EnTeteDossier etape={0} titre={td('profil.titre')} texte={td('profil.texte')}>
            <Encadre ton="succes" icone={CircleCheck}>
              <b>{td('profil.cv')}</b> {td('profil.cvSuite')}
            </Encadre>
          </EnTeteDossier>
          <RubriqueProfil icone={UserRound} titre={t('personnelles')} ouverte forcee={!!(e.prenom || e.nom || e.telephone || e.email)}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
              <CadrePhoto taille={120} photo={watch('photo') || undefined} onChange={(x) => setValue('photo', x, choix)} alt={t('photoAlt', { nom: compte.name })} />
              {identite}
            </div>
          </RubriqueProfil>
          <RubriqueProfil icone={MapPin} titre={t('localisationMobilite')} forcee={!!(e.pays || e.region || e.ville)}>
            {lieu}
            <div className="flex flex-col gap-3.5 border-t border-border pt-4">
              <div className="flex flex-col gap-0.5">
                <h3 className="text-base font-bold text-foreground">{t('mobilite')}</h3>
                <p className="text-sm text-foreground-soft">{t('mobiliteQuestion')}</p>
              </div>
              {mobilite}
            </div>
          </RubriqueProfil>
          <RubriqueProfil icone={GraduationCap} titre={t('projet')} forcee={!!(e.metiers || e.filiere || e.domaine || e.contrats || e.disponibilite)}>
            {metiers}
            {champTypes(true)}
            <div className="grid gap-3.5 sm:grid-cols-2">
              {ciblage}
              {disponibilite}
            </div>
            {presentation}
          </RubriqueProfil>
          <RubriqueProfil icone={Briefcase} titre={tp('parcours')}>
            {parcours}
          </RubriqueProfil>
          <RubriqueProfil icone={Globe} titre={t('competencesLangues')}>
            {competences}
            {champLangues(true)}
          </RubriqueProfil>
          <PiedFormulaire modifie={modifie} className="lg:justify-between">
            <Button type="button" variant="outline" disabled={!modifie || formState.isSubmitting} onClick={() => void brouillon()}>
              {td('profil.enregistrerBrouillon')}
            </Button>
            <Button type="submit" loading={formState.isSubmitting}>
              {td('enregistrerContinuer')}
              <ArrowRight aria-hidden />
            </Button>
          </PiedFormulaire>
        </>
      ) : (
        <>
          {/* « Modifier mon profil candidat », en quatre onglets (images du client, 2026-12-29). */}
          <h1 className="px-4 text-titre-sm font-extrabold tracking-[-0.02em] lg:px-0 lg:text-titre">{te('titre')}</h1>
          <EnTeteProfilCandidat compte={compte} profil={profil} photo={photoVue} metier={watch('metiers').join(', ')} lieu={lieuVu} onPhoto={(x) => setValue('photo', x, choix)}>
            <OngletsFormulaire onglets={ONGLETS.map((o) => ({ cle: o.cle, icone: o.icone, libelle: te(`onglets.${o.cle}`) }))} actif={ongletActif} onChange={changerOnglet} />
          </EnTeteProfilCandidat>
          <Encadre ton="info" icone={Info} className="max-lg:mx-4">
            {te('note')}
          </Encadre>
            <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-3">
              <Carte className="gap-4">
                {ongletActif === 'infos' && (
                  <>
                    {/* Comme l'image du client (2026-12-30) : l'identité et les pièces vérifiées côte à côte, puis le lieu ;
                        les préférences professionnelles ; la visibilité. Les mêmes champs que dans les autres onglets. */}
                    <GroupeChamps icone={UserRound} titre={t('personnelles')}>
                      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px] md:gap-5">
                        {noms}
                        <ul className="flex flex-col gap-2.5 max-md:border-t max-md:border-border max-md:pt-3.5" aria-label={te('pieces.titre')}>
                          {PIECES_VERIFIEES.map((c) => {
                            const etat = etatPiece(c)
                            return (
                              <li key={c} className="flex flex-col gap-1.5 rounded-md border border-border px-3 py-2.5 text-sm">
                                <b className="flex items-center gap-1.5 text-foreground">
                                  <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                                  {te(`pieces.${c}`)}
                                </b>
                                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <Badge variant={etat === 'verifie' ? 'green' : etat === 'envoye' ? 'amber' : 'gray'}>{te(`pieces.etats.${etat}`)}</Badge>
                                  <Lien to={ROUTES.profilPro('pieces')} className="text-meta font-bold text-primary underline">
                                    {te('pieces.lien')}
                                  </Lien>
                                </span>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                      {contact}
                      {lieu}
                    </GroupeChamps>
                    {/* Comme l'image du client (demande du 2026-12-30 : « organise ça bien ») : métier et filière, puis compétences
                        et langues côte à côte, puis la mobilité et les types d'opportunités, chacun sous un filet. */}
                    <GroupeChamps icone={Briefcase} titre={te('preferences')}>
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        {metiers}
                        {champFiliere}
                      </div>
                      <div className="grid gap-x-5 gap-y-3.5 border-t border-border pt-3.5 lg:grid-cols-2">
                        {competences}
                        {champLangues(true, true)}
                      </div>
                      <div className="border-t border-border pt-3.5">{mobilite}</div>
                      <div className="border-t border-border pt-3.5">{champTypes(true)}</div>
                    </GroupeChamps>
                    <GroupeChamps icone={Eye} titre={te('visibilite.titre')}>
                      <label className="flex items-center gap-3 text-sm font-semibold text-foreground">
                        <span className="flex-1">{te('visibilite.visible')}</span>
                        <Switch checked={watch('visible')} onCheckedChange={(x) => setValue('visible', x, choix)} />
                      </label>
                      <Button type="button" variant="link" className="self-start px-0" onClick={() => changerOnglet('visibilite')}>
                        {te('visibilite.gerer')}
                      </Button>
                    </GroupeChamps>
                  </>
                )}
                {ongletActif === 'projet' && (
                  <>
                    <GroupeChamps icone={ListChecks} titre={te('typesRecherches')}>
                      {champTypes(false)}
                    </GroupeChamps>
                    <GroupeChamps icone={Target} titre={te('ciblage')}>
                      {metiers}
                      <div className="grid gap-3.5 sm:grid-cols-2">{ciblage}</div>
                    </GroupeChamps>
                    {/* « Localisation et mobilité » (image du client ; nom demandé le 2026-12-30) : le lieu de résidence, puis la mobilité. */}
                    <GroupeChamps icone={MapPin} titre={t('localisationMobilite')}>
                      {/* « Où acceptez-vous de travailler ? » en haut du groupe (demande du 2026-12-30). */}
                      <h3 className="-mt-1 text-sm font-semibold text-foreground-soft">{t('mobiliteQuestion')}</h3>
                      {lieu}
                      {mobilite}
                    </GroupeChamps>
                    <GroupeChamps icone={CalendarClock} titre={te('disponibiliteFormat')}>
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        {disponibilite}
                        <fieldset className="flex flex-col gap-2">
                          <legend className="mb-2 text-sm font-bold text-foreground">
                            {te('format')} <span className="font-normal text-muted-foreground">{te('formatAide')}</span>
                          </legend>
                          <div className="flex flex-wrap gap-x-6 gap-y-2">
                            {MODES_TRAVAIL.map((m) => (
                              <CaseACocher key={m} label={tc(`emploi.modes.${m}`)} checked={watch('modes').includes(m)} onCheckedChange={(x) => basculer('modes', m, x === true)} />
                            ))}
                          </div>
                        </fieldset>
                      </div>
                    </GroupeChamps>
                    <GroupeChamps icone={MessageSquareText} titre={te('precisions')}>
                      {presentation}
                    </GroupeChamps>
                  </>
                )}
                {ongletActif === 'parcours' && (
                  <>
                    {parcours}
                    <GroupeChamps icone={Globe} titre={t('langues')}>
                      {champLangues(false)}
                    </GroupeChamps>
                  </>
                )}
                {ongletActif === 'visibilite' && (
                  <GroupeChamps icone={ShieldCheck} titre={te('visibilite.parametres')}>
                    <p className="-mt-2 text-sm text-foreground-soft">{te('visibilite.texte')}</p>
                    <div className="flex flex-col">
                      {/* Sans interrupteur : les deux choix dessous suffisent (demande du 2026-12-30). */}
                      <LigneReglage icone={Eye} titre={te('visibilite.profil')} texte={te('visibilite.profilTexte')} />
                      {/* Comme l'image du client : la question à gauche, les deux choix à droite, « Recommandé » sur le premier. */}
                      <div className="flex flex-col gap-2.5 pb-3.5 pl-8 sm:flex-row sm:items-start sm:gap-6">
                        <b id="mp-qui" className="text-meta text-foreground sm:w-44 sm:shrink-0 sm:pt-0.5">{te('visibilite.qui')}</b>
                        <RadioGroup aria-labelledby="mp-qui" value={watch('visible') ? 'visible' : 'masque'} onValueChange={(v) => void sauverVisibilite('visible', v === 'visible')} className="gap-2.5">
                          <label className="flex cursor-pointer flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                            <RadioGroupItem value="visible" />
                            {te('visibilite.entreprisesVerifiees')}
                            <Badge variant="green" className="gap-1">
                              <ShieldCheck className="size-3.5" aria-hidden />
                              {te('visibilite.recommande')}
                            </Badge>
                          </label>
                          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground">
                            <RadioGroupItem value="masque" />
                            {te('visibilite.aucuneEntreprise')}
                          </label>
                        </RadioGroup>
                      </div>
                      <LigneReglage icone={FileText} titre={te('visibilite.cv')} texte={te('visibilite.cvTexte')}>
                        <Switch checked={watch('voirCv')} onCheckedChange={(x) => void sauverVisibilite('voirCv', x)} aria-label={te('visibilite.cv')} />
                      </LigneReglage>
                      <LigneReglage icone={Mail} titre={te('visibilite.coordonnees')} texte={te('visibilite.coordonneesTexte')}>
                        <Switch checked={watch('coordonnees')} onCheckedChange={(x) => void sauverVisibilite('coordonnees', x)} aria-label={te('visibilite.coordonnees')} />
                      </LigneReglage>
                      <LigneReglage icone={Sparkles} titre={te('visibilite.suggere')} texte={te('visibilite.suggereTexte')}>
                        <Switch checked={watch('suggere')} onCheckedChange={(x) => void sauverVisibilite('suggere', x)} aria-label={te('visibilite.suggere')} />
                      </LigneReglage>
                      <LigneReglage icone={MapPin} titre={te('visibilite.lieu')} texte={[lieuVu, watch('cemac') ? te('visibilite.cemac') : ''].filter(Boolean).join(' · ')}>
                        <Button type="button" variant="link" size="sm" className="px-0" onClick={() => setOnglet('projet')}>
                          {te('visibilite.modifier')}
                        </Button>
                      </LigneReglage>
                    </div>
                  </GroupeChamps>
                )}
              </Carte>
              <AsideProfil onglet={ongletActif} compte={compte} profil={profil} />
            </div>
          {/* Sur « Visibilité », pas de bouton : tout s'y enregistre tout de suite ; le pied reste (caché) pour garder « Quitter sans enregistrer ? ». */}
          <PiedFormulaire modifie={modifie} garderSur={ROUTES.profilPro('modifier')} className={ongletActif === 'visibilite' ? 'hidden' : undefined}>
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
            {/* Gris tant que rien n'a changé dans l'onglet ; il enregistre l'onglet, puis ouvre le suivant (demande du 2026-12-30). */}
            <Button type="submit" loading={enCours} disabled={!modifieOnglet}>
              {td('enregistrerContinuer')}
              <ArrowRight aria-hidden />
            </Button>
          </PiedFormulaire>
        </>
      )}
      {formation && (
        <FenetreFormation
          ouverte
          diplome={formation.diplome}
          justificatifs={formation.diplome ? piecesDuParcours(justifs, formation.diplome.id, formation.diplome.type === 'certification' ? 'certificat' : 'diplome') : []}
          onFermer={() => setFormation(null)}
          onEnregistrer={async (d, nouveaux) => {
            setValue('diplomes', formation.diplome ? watch('diplomes').map((x) => (x.id === d.id ? d : x)) : [...watch('diplomes'), d], { shouldDirty: true })
            if (nouveaux.length) setValue('justificatifs', [...watch('justificatifs'), ...nouveaux], { shouldDirty: true })
          }}
        />
      )}
      {experience && (
        <FenetreExperience
          ouverte
          experience={experience.experience}
          piecesJointes={experience.experience ? piecesDuParcours(justifs, experience.experience.id) : []}
          onFermer={() => setExperience(null)}
          onEnregistrer={async (x, nouvelles) => {
            setValue('experiences', experience.experience ? watch('experiences').map((y) => (y.id === x.id ? x : y)) : [x, ...watch('experiences')], { shouldDirty: true })
            if (nouvelles.length) setValue('justificatifs', [...watch('justificatifs'), ...nouvelles], { shouldDirty: true })
          }}
        />
      )}
      {projet && (
        <FenetreProjet
          projet={projet.projet}
          piecesJointes={projet.projet ? piecesDuParcours(justifs, projet.projet.id) : []}
          onFermer={() => setProjet(null)}
          onEnregistrer={(x, nouvelles) => {
            setValue('projets', projet.projet ? watch('projets').map((y) => (y.id === x.id ? x : y)) : [...watch('projets'), x], { shouldDirty: true })
            if (nouvelles.length) setValue('justificatifs', [...watch('justificatifs'), ...nouvelles], { shouldDirty: true })
          }}
        />
      )}
      <AlertDialog open={!!ongletDemande} onOpenChange={(o) => !o && setOngletDemande(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tc('formulaire.quitter.titre')}</AlertDialogTitle>
            <AlertDialogDescription>{tc('formulaire.quitter.texte')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tc('formulaire.quitter.rester')}</AlertDialogCancel>
            <AlertDialogAction variant="destructive-solid" onClick={abandonnerOnglet}>
              {tc('formulaire.quitter.quitter')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ConfirmerNumero
        telephone={aConfirmer ? formaterNumero(aConfirmer.telephone) : undefined}
        onFermer={() => setAConfirmer(null)}
        onVerifie={async () => {
          if (!aConfirmer) return
          try {
            const { revalide } = await sauver(aConfirmer, true)
            setAConfirmer(null)
            apres(revalide, suiteRef.current)
          } catch (err) {
            console.error(err)
            toast.error(tc('errors.save'))
          }
        }}
      />
    </form>
  )
}
