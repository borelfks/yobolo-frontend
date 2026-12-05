import { GardeType } from '@/modules/ecole/espace-pro/components/GardeType'
import { useId, useState } from 'react'
import { Navigate, useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Trans, useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react'
import { useMonEcole } from '@/modules/compte/auth/hooks/useSession'
import { estCentreLinguistique, isTypeSlug, slugOfType } from '@/modules/ecole/etablissements/schoolTypes'
import { data, newId } from '@/data'
import { useDiplomes, useLanguesEmploi, useNomenclature, useParametres, useProgramme } from '@/data/hooks'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { CaseACocher, Champ, ListeDeroulante, ListeMultiple, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'
import { actifsDansLOrdre } from '@/shared/utils/referentiels'
import type { ElementNomenclature, Formation, FormuleCours, ModaliteCours, NiveauCecrl, PublicCours } from '@/shared/types'
import { EXAMENS_LANGUE, FORMULES_COURS, MODALITES_COURS, NIVEAUX_CECRL, PUBLICS_COURS, niveauxDuCours } from '@/shared/utils/coursLangue'
import { BoutonFichier, CartePro, EntetePro, ListeLibre, SquelettePro } from '@/shared/blocs/BlocsPro'
import { EditeurProgramme } from '@/modules/ecole/espace-pro/components/formations/EditeurProgramme'
import { ApercuFiche, ChoixNomenclature, ProgressionCreation, TitreNumerote, type Choix } from '@/modules/ecole/espace-pro/components/formations/FormulaireFormation'
import { useFormationsEcole } from '@/modules/ecole/espace-pro/hooks/useFormationsEcole'
import { IMAGE_FORMATION, NIVEAUX, PREFIXE_FORMATION_CREEE, codeFormation, modeCours, nomFormation, prefixer, sansVides, sousCles, texte, versLignesProgramme, versSemestresSaisis } from '@/modules/ecole/espace-pro/proData'
import { dateDesDonnees, formaterDate, jourISO, lireDateFrancaise } from '@/shared/utils/dates'
import { lireFichier, TAILLE_MAX_PHOTO } from '@/shared/utils/fichiers'
import { aChange } from '@/shared/utils/modifications'

/** Valeurs fixes des listes : enregistrées telles quelles, affichées via une clé de traduction. */
const NIVEAUX_CLES = ['none', 'probatoire', 'bac', 'btsHnd', 'licence'] as const
type Niveau = (typeof NIVEAUX_CLES)[number]
const DUREES = ['3', '6', '9', '12', '18', '24', '36']
/** Un cours de langue dure souvent moins longtemps : de 1 à 12 mois. */
const DUREES_COURS = ['1', '2', '3', '4', '6', '9', '12']
const MODES = ['Jour', 'Soir'] as const
const CLES_MODES = { Jour: 'jour', Soir: 'soir' } as const
const SANS_OPTION = 'aucune'
/** Les onglets du formulaire (segment de l'adresse) ; le premier n'a pas de segment. */
const ONGLETS = ['', 'presentation', 'admission'] as const
type Onglet = (typeof ONGLETS)[number]
const CLES_ONGLETS = { '': 'general', presentation: 'presentation', admission: 'admission' } as const
/** L'onglet de chaque champ obligatoire : après un essai d'enregistrement, on ouvre celui de la première erreur. */
const ONGLET_DU_CHAMP: Record<string, Onglet> = { diplome: '', specialite: '', langue: '', intitule: '', niveaux: '', duree: '', dateLimite: '', rentree: '', modes: '', description: 'presentation' }
const DATE_LONGUE = 'longueSimple' as const

/** L'heure d'enregistrement (ISO). */
const maintenant = () => new Date().toISOString()

/**
 * 4.2 Créer (ou modifier) une formation : nomenclature en cascade, nom composé,
 * organisation, description. Un centre linguistique y crée ses **cours de
 * langue** (demande du 2026-12-05) : langue, intitulé, niveaux CECRL (A1 à C2),
 * attestation, examens préparés, volume horaire, formules, mode
 * d'enseignement, public, test de niveau ; pas de débouchés.
 */
/** Réservée aux établissements (une auto-école va à ses permis). */
export function CreerFormation() {
  return (
    <GardeType pour="etablissement">
      <CreerFormationEtablissement />
    </GardeType>
  )
}

function CreerFormationEtablissement() {
  const { t } = useTranslation('pro', { keyPrefix: 'creer' })
  const { id, tab = '' } = useParams({ strict: false })
  const { ecole } = useMonEcole()
  const centre = estCentreLinguistique(ecole.type)
  const onglet: Onglet = ONGLETS.find((o) => o === tab) ?? ''
  const titre = centre ? (id ? t('cours.titreModifier') : t('cours.titre')) : id ? t('titreModifier') : t('titre')
  const adresse = (o: Onglet) => (id ? ROUTES.pro.editTraining(id, o || undefined) : ROUTES.pro.newTrainingTab(o || undefined))
  // Un segment inconnu ramène au premier onglet.
  if (tab !== onglet) return <Navigate to={adresse('')} replace />
  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        miettes={[{ label: centre ? t('cours.miette') : t('miette'), to: ROUTES.pro.trainings }, { label: titre, to: onglet ? adresse('') : undefined }, ...(onglet ? [{ label: t(`onglets.${CLES_ONGLETS[onglet]}`) }] : [])]}
        titre={titre}
        sousTitre={centre ? (id ? t('cours.sousTitreModifier') : t('cours.sousTitre')) : id ? t('sousTitreModifier') : t('sousTitre')}
        onglets={ONGLETS.map((o) => ({ label: t(`onglets.${CLES_ONGLETS[o]}`), to: adresse(o) }))}
      />
      <ChargementDonnees fallback={<SquelettePro cartes={3} colonne entete={false} />}>
        <FormulaireFormation key={id ?? 'nouvelle'} id={id} onglet={onglet} adresse={adresse} />
      </ChargementDonnees>
    </div>
  )
}

function FormulaireFormation({ id, onglet, adresse }: { id?: string; onglet: Onglet; adresse: (o: Onglet) => string }) {
  const { t } = useTranslation('pro', { keyPrefix: 'creer' })
  const { t: tp } = useTranslation('pro')
  const { t: tc } = useTranslation()
  const uid = useId()
  const navigate = useNavigate()
  const { ecole } = useMonEcole()
  // Un centre linguistique : ses formations sont des cours de langue.
  const centre = estCentreLinguistique(ecole.type)
  const langues = useLanguesEmploi()
  const { toutes } = useFormationsEcole()
  const reglages = useParametres(ecole.id)
  const nomenclature = useNomenclature()
  const element = (eid?: string) => nomenclature.find((x) => x.id === eid)
  // Les choix proposés : les éléments que l'équipe YIBOLO garde actifs (Référentiels › Formations), dans son ordre.
  const proposes = actifsDansLOrdre(nomenclature)
  const enfants = (parentId: string | undefined, niveau: ElementNomenclature['niveau']) => proposes.filter((x) => x.niveau === niveau && (!parentId || x.parentId === parentId))

  // En édition : la formation enregistrée.
  // « Dupliquer » ouvre une nouvelle formation préremplie avec une autre (`?depuis=`) ; rien n'est enregistré avant « Enregistrer ».
  const [recherche] = useParametresRecherche()
  const depuis = id ? undefined : (recherche.get('depuis') ?? undefined)
  const formation = toutes.find((f) => f.id === (id ?? depuis))
  const edit = formation ?? null
  // Champs que la fiche ne garde pas au format du formulaire : réglages `formation.<id>.*`.
  const saisis = id ? sousCles(`formation.${id}`, reglages) : {}
  // Les diplômes proposés : ceux du type de l'établissement.
  const slug = slugOfType(ecole.type)
  const diplomes = useDiplomes(isTypeSlug(slug) ? slug : 'autres').map((d) => d.nom)
  const specDepart = element(edit?.specialiteId)
  const filiereDepart = element(specDepart?.parentId)
  const domaineDepart = element(filiereDepart?.parentId)

  const [diplome, setDiplome] = useState(edit?.diplome ?? diplomes[0] ?? '')
  // Un cours de langue : la langue (la filière du cours), son intitulé, ses niveaux CECRL et le reste de sa fiche.
  const [langue, setLangue] = useState(edit?.niveauDepart ? edit.filiere : '')
  const [intitule, setIntitule] = useState(edit?.niveauDepart ? edit.nom : '')
  const [niveauDepart, setNiveauDepart] = useState<NiveauCecrl | ''>(edit?.niveauDepart ?? '')
  const [niveauVise, setNiveauVise] = useState<NiveauCecrl | ''>(edit?.niveauVise ?? '')
  const [examens, setExamens] = useState<string[]>(edit?.examens ?? [])
  const [volume, setVolume] = useState(edit?.volumeHoraire ? String(edit.volumeHoraire) : '')
  const [formules, setFormules] = useState<FormuleCours[]>(edit?.formules ?? [])
  const [modalite, setModalite] = useState<ModaliteCours>(edit?.modalite ?? 'presentiel')
  const [publics, setPublics] = useState<PublicCours[]>(edit?.publics ?? [])
  const [testNiveau, setTestNiveau] = useState(edit?.testNiveau ?? true)
  const [secteur, setSecteur] = useState(domaineDepart?.parentId ?? '')
  const [domaine, setDomaine] = useState(domaineDepart?.id ?? '')
  const [specialite, setSpecialite] = useState(specDepart?.id ?? '')
  const [option, setOption] = useState(edit?.optionId ?? '')
  const [niveau, setNiveau] = useState<Niveau>(() => NIVEAUX_CLES.find((l) => l === saisis.niveau) ?? 'bac')
  const [duree, setDuree] = useState(edit?.dureeMois ? String(edit.dureeMois) : '')
  const [modes, setModes] = useState<string[]>(() => {
    const m = saisis.modes
    if (typeof m === 'string') return m.split(',').filter((x) => x === 'Jour' || x === 'Soir')
    return edit ? (edit.mode === 'Jour & Soir' ? ['Jour', 'Soir'] : [edit.mode]) : ['Jour', 'Soir']
  })
  const [dateLimite, setDateLimite] = useState(() => texte(saisis, 'dateLimite', edit?.dateLimite ?? ''))
  const [description, setDescription] = useState(() => texte(saisis, 'description', formation?.description ?? ''))
  // La rentrée est gardée en français dans les données (« 06 oct. 2026 ») ; le champ date veut « 2026-10-06 ».
  const [rentree, setRentree] = useState(() => {
    const d = edit?.rentree ? lireDateFrancaise(edit.rentree) : undefined
    return d ? jourISO(d) : ''
  })
  // Photo choisie (data URL) ; sans photo, la couverture de l'établissement.
  const [photo, setPhoto] = useState<string | undefined>(() => (formation?.image && formation.image !== IMAGE_FORMATION ? (formation.photoEntete ?? formation.image) : undefined))
  const [objectifs, setObjectifs] = useState<string[]>(() => formation?.objectifs ?? [])
  const [selection, setSelection] = useState(() => formation?.selection ?? '')
  const [pieces, setPieces] = useState<string[]>(() => formation?.pieces ?? [])
  const [debouches, setDebouches] = useState<string[]>(() => formation?.debouches ?? [])
  const [secteurs, setSecteurs] = useState<string[]>(() => formation?.secteurs ?? [])
  const [carriere, setCarriere] = useState<string[]>(() => formation?.carriere ?? [])
  const programme = useProgramme(id ?? depuis ?? '')
  const [semestres, setSemestres] = useState(() => versSemestresSaisis(programme))
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [enCours, setEnCours] = useState(false)
  // Toute la saisie, comparée à celle de départ : quitter avec des changements demande confirmation (« Quitter sans enregistrer ? »),
  // et une formation modifiée garde « Enregistrer » gris tant que rien n'a changé. Les onglets du formulaire se traversent sans fenêtre.
  const saisie = { diplome, secteur, domaine, specialite, option, niveau, duree, modes, dateLimite, description, rentree, photo, objectifs, selection, pieces, debouches, secteurs, carriere, semestres, langue, intitule, niveauDepart, niveauVise, examens, volume, formules, modalite, publics, testNiveau }
  const [depart] = useState(saisie)
  const change = aChange(saisie, depart)

  const choix = (xs: ElementNomenclature[]): Choix[] => xs.map((x) => ({ value: x.id, label: x.nom }))
  const options = specialite ? choix(enfants(specialite, 'option')) : []
  const spec = element(specialite)
  const filiere = element(spec?.parentId)
  const opt = element(option)
  // Le nom de la formation : composé à partir du diplôme, de la spécialité et de l'option ; un cours de langue a l'intitulé que le centre lui donne.
  const nom = centre ? intitule.trim() : spec ? nomFormation(diplome, spec.nom, opt?.nom) : (edit?.nom ?? '')
  const niveaux = niveauxDuCours({ niveauDepart: niveauDepart || undefined, niveauVise: niveauVise || undefined })
  const chemin = centre ? [langue, niveaux].filter(Boolean).join(' · ') : [element(secteur)?.nom, element(domaine)?.nom, filiere?.nom].filter(Boolean).join(' › ')
  // Langues proposées : celles de l'admin, et celle du cours si elle a été retirée depuis.
  const languesProposees = [...langues, ...(langue && !langues.includes(langue) ? [langue] : [])]
  const faits = {
    general: centre ? !!langue && !!intitule.trim() && !!niveauDepart && !!niveauVise && !!diplome : !!diplome && !!spec,
    organisation: !!duree && modes.length > 0 && !!dateLimite && !!rentree,
    description: description.trim().length >= 10,
    admission: !!selection.trim() || sansVides(pieces).length > 0,
    programme: versLignesProgramme(semestres, '').length > 0,
    debouches: sansVides(debouches).length + sansVides(secteurs).length + sansVides(carriere).length > 0,
  }
  const choisirPhoto = async (fichier: File) => {
    if (fichier.size > TAILLE_MAX_PHOTO) return void toast.error(t('champs.photoTropLourde'))
    setPhoto(await lireFichier(fichier))
  }
  const libelleDuree = (d: string) => tp('commun.duree', { count: Number(d) })
  const apercuLignes: [string, string][] = [
    [centre ? t('cours.apercu.certification') : t('apercu.diplome'), diplome || '—'],
    ...(centre ? ([[t('cours.apercu.langue'), langue || '—'], [t('cours.apercu.niveaux'), niveaux || '—']] as [string, string][]) : ([[t('apercu.filiere'), filiere?.nom ?? edit?.filiere ?? '—']] as [string, string][])),
    [t('apercu.duree'), duree ? libelleDuree(duree) : '—'],
    [centre ? t('cours.champs.horaires') : t('apercu.cours'), modes.length ? MODES.filter((m) => modes.includes(m)).map((m) => t(`modes.${CLES_MODES[m]}`)).join(' & ') : '—'],
    [t('apercu.dateLimite'), dateLimite ? formaterDate(dateLimite, DATE_LONGUE) : '—'],
    [centre ? t('cours.champs.debut') : t('apercu.rentree'), rentree ? formaterDate(rentree, DATE_LONGUE) : '—'],
  ]

  /** Enregistre la fiche et sa ligne du tableau. « Publiée » tout de suite (pas de validation par YIBOLO) ; sinon « Brouillon ». */
  const enregistrer = async () => {
    const fid = id ?? newId(PREFIXE_FORMATION_CREEE)
    const code = (id && edit?.code) || codeFormation(nom, diplome)
    // Un cours de langue : sa langue est sa filière (et son domaine, pour les filtres de l'annuaire).
    const nomFiliere = centre ? langue : (filiere?.nom ?? edit?.filiere ?? '')
    const texteRentree = rentree ? dateDesDonnees(new Date(`${rentree}T00:00:00`)) : ''
    const fiche: Formation = {
      // En modification : la fiche enregistrée ; une copie ne garde que ce que le formulaire reprend.
      ...(id && formation ? formation : { etablissementId: ecole.id }),
      // La photo choisie, sinon la couverture de l'établissement (plus la même photo pour toutes les formations).
      image: photo ?? ecole.couverture ?? ecole.image ?? IMAGE_FORMATION,
      photoEntete: undefined,
      rentree: texteRentree,
      objectifs: sansVides(objectifs),
      debouches: sansVides(debouches),
      secteurs: sansVides(secteurs),
      carriere: sansVides(carriere),
      selection: selection.trim() || undefined,
      pieces: sansVides(pieces),
      id: fid,
      nom,
      code,
      filiere: nomFiliere,
      specialiteId: centre ? undefined : spec?.id,
      optionId: centre ? undefined : opt?.id,
      // Domaine de l'annuaire (filtre « Filière ») : celui des formations de la même filière ; la langue pour un cours.
      domaine: centre ? langue : formation?.filiere === nomFiliere && formation.domaine ? formation.domaine : toutes.find((x) => x.filiere === nomFiliere && x.domaine)?.domaine,
      diplome,
      niveau: centre ? niveaux : NIVEAUX[niveau],
      ...(centre
        ? {
            niveauDepart: niveauDepart || undefined,
            niveauVise: niveauVise || undefined,
            examens,
            volumeHoraire: Number(volume.replace(/\D/g, '')) || undefined,
            formules,
            modalite,
            publics,
            testNiveau,
            debouches: [],
            secteurs: [],
            carriere: [],
          }
        : {}),
      dureeMois: Number(duree),
      mode: modeCours(modes),
      dateLimite: dateLimite || undefined,
      description,
      // Publiée pour la première fois : elle prend place dans le fil de l'accueil à cette date.
      publieeLe: (id && formation?.publieeLe) || maintenant(),
    }
    await data.put('formations', fiche)
    // Le programme : les semestres d'avant sont remplacés par ceux du formulaire.
    if (id) for (const s of programme) await data.remove('programme', s.id)
    for (const s of versLignesProgramme(semestres, fid)) await data.create('programme', s, 'semestre')
    await data.put('parametres', { id: ecole.id, valeurs: { ...reglages, ...prefixer(`formation.${fid}`, { niveau, modes: modes.join(','), dateLimite, description }) } })
  }

  // « Enregistrer et continuer » mène d'onglet en onglet ; au dernier, la formation est publiée tout de suite.
  const envoyer = async () => {
    const e: Record<string, string> = {}
    if (!diplome) e.diplome = centre ? t('cours.erreurs.certification') : t('erreurs.diplome')
    if (centre) {
      if (!langue) e.langue = t('cours.erreurs.langue')
      if (!intitule.trim()) e.intitule = t('cours.erreurs.intitule')
      if (!niveauDepart || !niveauVise) e.niveaux = t('cours.erreurs.niveauxManquants')
      else if (NIVEAUX_CECRL.indexOf(niveauVise) < NIVEAUX_CECRL.indexOf(niveauDepart)) e.niveaux = t('cours.erreurs.niveaux')
    } else if (!spec) e.specialite = t('erreurs.specialite')
    if (!duree) e.duree = t('erreurs.duree')
    if (!dateLimite) e.dateLimite = t('erreurs.dateLimite')
    if (!rentree) e.rentree = t('erreurs.rentree')
    if (modes.length === 0) e.modes = t('erreurs.modes')
    if (description.trim().length < 10) e.description = t('erreurs.description')
    // Avant le dernier onglet : on vérifie celui-ci, puis on passe au suivant (« Enregistrer et continuer »).
    const suivant = ONGLETS[ONGLETS.indexOf(onglet) + 1]
    if (suivant !== undefined) {
      const ici = Object.fromEntries(Object.entries(e).filter(([c]) => (ONGLET_DU_CHAMP[c] ?? '') === onglet))
      setErreurs(ici)
      if (Object.keys(ici).length > 0) return void toast.error(t('erreurs.corriger'))
      return void navigate({ href: adresse(suivant), ignoreBlocker: true })
    }
    // Au dernier onglet : tout le formulaire est vérifié, puis la formation est publiée.
    setErreurs(e)
    if (Object.keys(e).length > 0) {
      // Les erreurs sont peut-être dans un autre onglet : on ouvre celui de la première.
      const ouvrir = Object.keys(e).map((c) => ONGLET_DU_CHAMP[c] ?? '')
      if (!ouvrir.includes(onglet)) void navigate({ href: adresse(ouvrir[0] ?? '') })
      return void toast.error(t('erreurs.corriger'))
    }
    setEnCours(true)
    try {
      await enregistrer()
      toast.success(centre ? t('cours.publie') : t('publiee'))
      // Enregistrée : on part sans « Quitter sans enregistrer ? ».
      void navigate({ href: ROUTES.pro.trainings, ignoreBlocker: true })
    } finally {
      setEnCours(false)
    }
  }

  const liste = (cle: string, label: string, requis: boolean, valeur: string, onChange: (v: string) => void, groupes: { titre?: string; choix: Choix[] }[], vide: string) => (
    <Champ id={`${uid}-${cle}`} label={label} requis={requis} erreur={erreurs[cle]}>
      <ChoixNomenclature id={`${uid}-${cle}`} valeur={valeur} onChange={onChange} groupes={groupes} vide={vide} invalide={!!erreurs[cle]} />
    </Champ>
  )

  return (
    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <section aria-live="polite" className="flex flex-col gap-1.5 border-y border-border bg-card p-5 lg:rounded-lg lg:border">
          <span className="flex items-center gap-1.5 text-meta font-bold text-primary">
            <Sparkles className="size-4" aria-hidden />
            {centre ? t('cours.nom.label') : t('nom.label')}
          </span>
          {spec || nom ? (
            <>
              <b className="text-xl leading-snug text-foreground">{nom}</b>
              {chemin && <span className="text-meta text-muted-foreground">{chemin}</span>}
            </>
          ) : (
            <span className="text-sm text-muted-foreground">{centre ? t('cours.nom.vide') : t('nom.vide')}</span>
          )}
        </section>
        {onglet === '' && centre && (
          <>
            <CartePro titre={<TitreNumerote n={1}>{t('cours.blocs.general')}</TitreNumerote>}>
              <div className="grid gap-3.5 lg:grid-cols-2">
                <Champ id={`${uid}-langue`} label={t('cours.champs.langue')} requis erreur={erreurs.langue}>
                  <ListeDeroulante id={`${uid}-langue`} valeur={langue} onChange={setLangue} placeholder={t('champs.choisir')} invalide={!!erreurs.langue} options={languesProposees.map((l) => ({ value: l, label: l }))} />
                </Champ>
                <Champ id={`${uid}-intitule`} label={t('cours.champs.intitule')} requis erreur={erreurs.intitule}>
                  <Input id={`${uid}-intitule`} value={intitule} maxLength={80} placeholder={t('cours.champs.intituleExemple')} onChange={(e) => setIntitule(e.target.value)} aria-invalid={!!erreurs.intitule || undefined} />
                </Champ>
                <Champ id={`${uid}-depart`} label={t('cours.champs.niveauDepart')} requis erreur={erreurs.niveaux}>
                  <ListeDeroulante id={`${uid}-depart`} valeur={niveauDepart} onChange={(v) => setNiveauDepart(NIVEAUX_CECRL.find((n) => n === v) ?? '')} placeholder={t('champs.choisir')} invalide={!!erreurs.niveaux} options={NIVEAUX_CECRL.map((n) => ({ value: n, label: tc('coursLangue.niveau', { niveau: n, nom: tc(`coursLangue.niveaux.${n}`) }) }))} />
                </Champ>
                <Champ id={`${uid}-vise`} label={t('cours.champs.niveauVise')} requis aide={t('cours.champs.niveauxAide')}>
                  <ListeDeroulante id={`${uid}-vise`} valeur={niveauVise} onChange={(v) => setNiveauVise(NIVEAUX_CECRL.find((n) => n === v) ?? '')} placeholder={t('champs.choisir')} invalide={!!erreurs.niveaux} options={NIVEAUX_CECRL.map((n) => ({ value: n, label: tc('coursLangue.niveau', { niveau: n, nom: tc(`coursLangue.niveaux.${n}`) }) }))} />
                </Champ>
                <Champ id={`${uid}-certification`} label={t('cours.champs.certification')} requis erreur={erreurs.diplome}>
                  <ListeDeroulante id={`${uid}-certification`} valeur={diplome} onChange={setDiplome} placeholder={t('champs.choisir')} invalide={!!erreurs.diplome} options={diplomes.map((d) => ({ value: d, label: d }))} />
                </Champ>
                <Champ id={`${uid}-examens`} label={t('cours.champs.examens')} facultatif aide={t('cours.champs.examensAide')}>
                  <ListeMultiple id={`${uid}-examens`} valeurs={examens} onChange={setExamens} placeholder={t('cours.champs.aucunExamen')} options={EXAMENS_LANGUE.map((x) => ({ value: x, label: x }))} />
                </Champ>
              </div>
            </CartePro>
            <CartePro titre={<TitreNumerote n={2}>{t('cours.blocs.organisation')}</TitreNumerote>}>
              <div className="grid gap-3.5 lg:grid-cols-2">
                <Champ id={`${uid}-duree`} label={t('champs.duree')} requis erreur={erreurs.duree}>
                  <ListeDeroulante id={`${uid}-duree`} valeur={duree} onChange={setDuree} placeholder={t('champs.choisir')} invalide={!!erreurs.duree} options={DUREES_COURS.map((d) => ({ value: d, label: libelleDuree(d) }))} />
                </Champ>
                <Champ id={`${uid}-volume`} label={t('cours.champs.volume')} facultatif>
                  <Input id={`${uid}-volume`} inputMode="numeric" value={volume} placeholder={t('cours.champs.volumeExemple')} onChange={(e) => setVolume(e.target.value)} />
                </Champ>
                <Champ id={`${uid}-date`} label={t('champs.dateLimite')} requis erreur={erreurs.dateLimite}>
                  <Input id={`${uid}-date`} type="date" value={dateLimite} onChange={(e) => setDateLimite(e.target.value)} aria-invalid={!!erreurs.dateLimite || undefined} />
                </Champ>
                <Champ id={`${uid}-rentree`} label={t('cours.champs.debut')} requis erreur={erreurs.rentree}>
                  <Input id={`${uid}-rentree`} type="date" value={rentree} onChange={(e) => setRentree(e.target.value)} aria-invalid={!!erreurs.rentree || undefined} />
                </Champ>
              </div>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-bold text-foreground">
                  {t('cours.champs.horaires')} <span className="text-destructive">*</span>
                </legend>
                <ToggleGroup type="multiple" variant="outline" size="lg" value={modes} onValueChange={setModes} className="flex-wrap">
                  {MODES.map((m) => (
                    <ToggleGroupItem key={m} value={m}>
                      {t(`modes.${CLES_MODES[m]}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                {erreurs.modes && <p className="text-xs font-semibold text-destructive">{erreurs.modes}</p>}
              </fieldset>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-bold text-foreground">{t('cours.champs.formules')}</legend>
                <ToggleGroup type="multiple" variant="outline" size="lg" value={formules} onValueChange={(v) => setFormules(FORMULES_COURS.filter((x) => v.includes(x)))} className="flex-wrap">
                  {FORMULES_COURS.map((x) => (
                    <ToggleGroupItem key={x} value={x}>
                      {tc(`coursLangue.formules.${x}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </fieldset>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-bold text-foreground">{t('cours.champs.modalite')}</legend>
                <ToggleGroup type="single" variant="outline" size="lg" value={modalite} onValueChange={(v) => v && setModalite(MODALITES_COURS.find((x) => x === v) ?? 'presentiel')} className="flex-wrap">
                  {MODALITES_COURS.map((x) => (
                    <ToggleGroupItem key={x} value={x}>
                      {tc(`coursLangue.modalites.${x}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </fieldset>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-bold text-foreground">{t('cours.champs.publics')}</legend>
                <ToggleGroup type="multiple" variant="outline" size="lg" value={publics} onValueChange={(v) => setPublics(PUBLICS_COURS.filter((x) => v.includes(x)))} className="flex-wrap">
                  {PUBLICS_COURS.map((x) => (
                    <ToggleGroupItem key={x} value={x}>
                      {tc(`coursLangue.publics.${x}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </fieldset>
              <CaseACocher label={t('cours.champs.testNiveau')} checked={testNiveau} onCheckedChange={(v) => setTestNiveau(v === true)} />
            </CartePro>
          </>
        )}
        {onglet === '' && !centre && (
          <>
            <CartePro titre={<TitreNumerote n={1}>{t('blocs.general')}</TitreNumerote>}>
              <div className="grid gap-3.5 lg:grid-cols-2">
                {liste('diplome', t('champs.diplome'), true, diplome, setDiplome, [{ choix: diplomes.map((d) => ({ value: d, label: d })) }], t('champs.choisir'))}
                {liste('secteur', t('champs.secteur'), true, secteur, (v) => (setSecteur(v), setDomaine(''), setSpecialite(''), setOption('')), [{ choix: choix(enfants(undefined, 'secteur')) }], t('champs.choisir'))}
                {liste('domaine', t('champs.domaine'), true, domaine, (v) => (setDomaine(v), setSpecialite(''), setOption('')), [{ choix: secteur ? choix(enfants(secteur, 'domaine')) : [] }], secteur ? t('champs.choisir') : t('champs.secteurDabord'))}
                {liste('specialite', t('champs.specialite'), true, specialite, (v) => (setSpecialite(v), setOption('')), domaine ? enfants(domaine, 'filiere').map((f) => ({ titre: t('champs.groupeFiliere', { nom: f.nom }), choix: choix(enfants(f.id, 'specialite')) })) : [], domaine ? t('champs.choisir') : t('champs.domaineDabord'))}
                {liste('option', t('champs.option'), false, option, (v) => setOption(v === SANS_OPTION ? '' : v), [{ choix: options.length ? [{ value: SANS_OPTION, label: t('champs.sansOption') }, ...options] : [] }], specialite && options.length === 0 ? t('champs.aucuneOption') : t('champs.facultatif'))}
                {liste('niveau', t('champs.niveau'), true, niveau, (v) => setNiveau(NIVEAUX_CLES.find((l) => l === v) ?? 'bac'), [{ choix: NIVEAUX_CLES.map((l) => ({ value: l, label: t(`niveaux.${l}`) })) }], t('champs.choisir'))}
              </div>
            </CartePro>
            <CartePro titre={<TitreNumerote n={2}>{t('blocs.organisation')}</TitreNumerote>}>
              <div className="grid gap-3.5 lg:grid-cols-2">
                <Champ id={`${uid}-duree`} label={t('champs.duree')} requis erreur={erreurs.duree}>
                  <ListeDeroulante id={`${uid}-duree`} valeur={duree} onChange={setDuree} placeholder={t('champs.choisir')} invalide={!!erreurs.duree} options={DUREES.map((d) => ({ value: d, label: libelleDuree(d) }))} />
                </Champ>
                <Champ id={`${uid}-date`} label={t('champs.dateLimite')} requis erreur={erreurs.dateLimite}>
                  <Input id={`${uid}-date`} type="date" value={dateLimite} onChange={(e) => setDateLimite(e.target.value)} aria-invalid={!!erreurs.dateLimite || undefined} />
                </Champ>
                <Champ id={`${uid}-rentree`} label={t('champs.rentree')} requis erreur={erreurs.rentree}>
                  <Input id={`${uid}-rentree`} type="date" value={rentree} onChange={(e) => setRentree(e.target.value)} aria-invalid={!!erreurs.rentree || undefined} />
                </Champ>
              </div>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-bold text-foreground">
                  {t('champs.typeCours')} <span className="text-destructive">*</span>
                </legend>
                <ToggleGroup type="multiple" variant="outline" size="lg" value={modes} onValueChange={setModes} className="flex-wrap">
                  {MODES.map((m) => (
                    <ToggleGroupItem key={m} value={m}>
                      {t(`modes.${CLES_MODES[m]}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                {erreurs.modes && <p className="text-xs font-semibold text-destructive">{erreurs.modes}</p>}
              </fieldset>
            </CartePro>
          </>
        )}
        {onglet === 'presentation' && (
          <>
            <CartePro titre={<TitreNumerote n={3}>{centre ? t('cours.blocs.description') : t('blocs.description')}</TitreNumerote>}>
              <Champ id={`${uid}-desc`} label={t('champs.presentation')} requis erreur={erreurs.description}>
                <Textarea id={`${uid}-desc`} rows={4} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} aria-invalid={!!erreurs.description || undefined} />
                <span className="text-right text-xs font-medium text-muted-foreground">{tp('profil.general.caracteres', { n: description.length, max: 300 })}</span>
              </Champ>
              <Champ id={`${uid}-photo`} label={t('champs.photo')} facultatif aide={t('champs.photoAide')}>
                <div className="flex flex-wrap items-center gap-3.5">
                  <img src={photo ?? ecole.couverture ?? ecole.image} alt={t('champs.photo')} className="h-[100px] w-[160px] max-w-full shrink-0 rounded-md bg-muted object-cover" />
                  <span className="flex flex-wrap gap-2">
                    <BoutonFichier label={photo ? t('champs.remplacerPhoto') : t('champs.choisirPhoto')} accept="image/png,image/jpeg" onFichier={(f) => void choisirPhoto(f)} />
                    {photo && (
                      <Button type="button" variant="ghost" size="sm" className="h-[34px] text-destructive hover:text-destructive" onClick={() => setPhoto(undefined)}>
                        {t('champs.retirerPhoto')}
                      </Button>
                    )}
                  </span>
                </div>
              </Champ>
              <Champ id={`${uid}-objectifs`} label={t('champs.objectifs')} facultatif>
                <ListeLibre id={`${uid}-objectifs`} valeurs={objectifs} onChange={setObjectifs} textes={{ aria: (n) => t('objectifs.aria', { n }), retirer: (n) => t('objectifs.retirer', { n }), ajouter: t('objectifs.ajouter'), exemple: t('objectifs.exemple') }} />
              </Champ>
            </CartePro>
            {/* Un cours de langue n'a pas de débouchés. */}
            {!centre && (
              <CartePro titre={<TitreNumerote n={4}>{t('blocs.debouches')}</TitreNumerote>}>
                <Champ id={`${uid}-debouches`} label={t('champs.debouches')} facultatif>
                  <ListeLibre id={`${uid}-debouches`} valeurs={debouches} onChange={setDebouches} textes={{ aria: (n) => t('debouches.aria', { n }), retirer: (n) => t('debouches.retirer', { n }), ajouter: t('debouches.ajouter'), exemple: t('debouches.exemple') }} />
                </Champ>
                <Champ id={`${uid}-secteurs`} label={t('champs.secteurs')} facultatif>
                  <ListeLibre id={`${uid}-secteurs`} valeurs={secteurs} onChange={setSecteurs} textes={{ aria: (n) => t('secteurs.aria', { n }), retirer: (n) => t('secteurs.retirer', { n }), ajouter: t('secteurs.ajouter'), exemple: t('secteurs.exemple') }} />
                </Champ>
                <Champ id={`${uid}-carriere`} label={t('champs.carriere')} facultatif aide={t('champs.carriereAide')}>
                  <ListeLibre id={`${uid}-carriere`} valeurs={carriere} onChange={setCarriere} textes={{ aria: (n) => t('carriere.aria', { n }), retirer: (n) => t('carriere.retirer', { n }), ajouter: t('carriere.ajouter'), exemple: t('carriere.exemple') }} />
                </Champ>
              </CartePro>
            )}
          </>
        )}
        {onglet === 'admission' && (
          <>
            <CartePro titre={<TitreNumerote n={5}>{t('blocs.admission')}</TitreNumerote>}>
              <Champ id={`${uid}-selection`} label={t('champs.selection')} facultatif>
                <Input id={`${uid}-selection`} value={selection} maxLength={120} placeholder={t('champs.selectionExemple')} onChange={(e) => setSelection(e.target.value)} />
              </Champ>
              <Champ id={`${uid}-pieces`} label={t('champs.pieces')} facultatif>
                <ListeLibre id={`${uid}-pieces`} valeurs={pieces} onChange={setPieces} textes={{ aria: (n) => t('pieces.aria', { n }), retirer: (n) => t('pieces.retirer', { n }), ajouter: t('pieces.ajouter'), exemple: t('pieces.exemple') }} />
              </Champ>
            </CartePro>
            <CartePro titre={<TitreNumerote n={6}>{t('blocs.programme')}</TitreNumerote>} description={t('programme.aide')}>
              <EditeurProgramme id={`${uid}-programme`} semestres={semestres} onChange={setSemestres} />
            </CartePro>
          </>
        )}
        <PiedFormulaire modifie={change} garderSur={id ? ROUTES.pro.editTraining(id) : ROUTES.pro.newTraining}>
          <Button asChild variant="outline">
            <Lien to={ROUTES.pro.trainings}>{tp('commun.annuler')}</Lien>
          </Button>
          {/* Une formation modifiée : « Enregistrer » gris tant que rien n'a changé (au dernier onglet). */}
          <Button loading={enCours} disabled={!!id && !change && onglet === ONGLETS[ONGLETS.length - 1]} onClick={() => void envoyer()}>
            {onglet !== ONGLETS[ONGLETS.length - 1] ? t('actions.continuer') : id ? tp('commun.enregistrerModifications') : t('actions.publier')}
          </Button>
        </PiedFormulaire>
      </div>
      <aside className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-[84px]">
        <ProgressionCreation
          etapes={[
            { nom: centre ? t('cours.blocs.general') : t('blocs.general'), faite: faits.general },
            { nom: centre ? t('cours.blocs.organisation') : t('blocs.organisation'), faite: faits.organisation },
            { nom: centre ? t('cours.blocs.description') : t('blocs.description'), faite: faits.description },
            ...(centre ? [] : [{ nom: t('blocs.debouches'), faite: faits.debouches }]),
            { nom: t('blocs.admission'), faite: faits.admission },
            { nom: t('blocs.programme'), faite: faits.programme },
          ]}
        />
        <CartePro titre={t('bonASavoir.titre')} serree>
          <p className="text-sm text-foreground-soft">
            <Trans t={t} i18nKey="bonASavoir.requis" components={{ req: <span className="text-destructive" /> }} />
          </p>
          <p className="text-sm text-foreground-soft">{t('bonASavoir.exact')}</p>
          <p className="text-sm text-foreground-soft">{centre ? t('cours.bonASavoir') : t('bonASavoir.publiee')}</p>
        </CartePro>
        <CartePro titre={centre ? t('cours.apercu.titre') : t('apercu.titre')} serree>
          <ApercuFiche nom={nom || (centre ? t('cours.apercu.sansNom') : t('apercu.sansNom'))} etablissement={ecole.nom} lignes={apercuLignes} />
        </CartePro>
      </aside>
    </div>
  )
}
