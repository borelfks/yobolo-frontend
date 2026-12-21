import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowRight, Award, Building2, CircleCheck, Download, GraduationCap, Info, Languages, Layers, MapPin, Moon, Phone, Search, Sun, X, type LucideIcon } from 'lucide-react'
import { useAccords, useActualites, useDocuments, useFaq, useFichiers, useMedias, useRubriquesGalerie } from '@/data/hooks'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/shadcn/accordion'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/shared/shadcn/dialog'
import { Input } from '@/shared/shadcn/input'
import { VisionneuseMedias, type MediaVisionneuse } from '@/shared/blocs/Visionneuse'
import { CarteLieu } from '@/shared/blocs/CarteLieu'
import { lienSiteWeb } from '@/shared/utils/liens'
import { Lien } from '@/shared/ui/Lien'
import type { Actualite as ActualiteType, Etablissement, Formation } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { telecharger } from '@/shared/utils/fichiers'
import { mesurer } from '@/shared/utils/mesures'
import { ROUTES } from '@/shared/utils/routes'
import { BoutonFavori, Carte, RangeePuces, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { useIconeFormation } from '@/shared/hooks/useIconeFormation'
import { MenuTri } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { TuileAlbum, TuilePhoto, TuileVideo } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { modeKey } from '@/modules/ecole/etablissements/schoolLinks'
import { prochaineRentree, principalesFilieres } from '@/modules/ecole/etablissements/schoolListing'
import { estCentreLinguistique } from '@/modules/ecole/etablissements/schoolTypes'
import { useCoursDe } from '@/modules/ecole/etablissements/hooks/useCoursDe'
import type { VisibiliteFiche } from '@/modules/ecole/etablissements/hooks/useVisibilite'
import { parseISO, startOfDay } from 'date-fns'
import { demoDate, formaterDate } from '@/shared/utils/dates'

/** Une ligne « libellé … valeur » des rubriques (gris à gauche, en gras à droite). */
export function LigneInfo({ cle, valeur }: { cle: string; valeur: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-border py-3 text-sm">
      <dt className="text-muted-foreground">{cle}</dt>
      <dd className="min-w-0 text-right font-bold [overflow-wrap:anywhere] text-foreground">{valeur}</dd>
    </div>
  )
}

/** Une actualité : photo, catégorie et date, titre ; un clic ouvre son détail (texte complet, date limite). */
function CarteActualite({ actualite, petite }: { actualite: ActualiteType; petite?: boolean }) {
  const { t } = useTranslation('schools')
  const [ouverte, setOuverte] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOuverte(true)}
        aria-label={t('fiche.actualite.lire', { titre: actualite.titre })}
        className="group flex cursor-pointer flex-wrap items-center gap-4 rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring"
      >
        <img src={actualite.image} alt="" className={cn('max-w-full flex-[1_1_180px] rounded-md object-cover', petite ? 'h-[110px]' : 'h-[130px]')} />
        <span className="flex flex-[999_1_240px] flex-col gap-1.5">
          <span className="text-xs font-bold text-primary-strong">
            {actualite.categorie} · {demoDate(actualite.date)}
          </span>
          <b className={cn('leading-snug text-foreground group-hover:text-primary group-hover:underline', petite ? 'text-ui' : 'text-base')}>{actualite.titre}</b>
          <span className="text-meta font-bold text-primary">{t('fiche.actualite.voir')}</span>
        </span>
      </button>
      <Dialog open={ouverte} onOpenChange={setOuverte}>
        <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] gap-3.5 overflow-y-auto p-0 sm:max-w-[560px]">
          <div className="relative">
            <img src={actualite.image} alt="" className="h-[200px] w-full object-cover sm:rounded-t-lg" />
            <DialogClose asChild>
              <Button variant="outline" size="icon-sm" aria-label={t('fiche.actualite.fermer')} className="absolute top-3 right-3 bg-card shadow-thumb">
                <X aria-hidden />
              </Button>
            </DialogClose>
          </div>
          <div className="flex flex-col gap-3 px-5 pb-5">
            <span className="text-xs font-bold text-primary-strong">
              {actualite.categorie} · {demoDate(actualite.date)}
            </span>
            <DialogTitle className="text-xl leading-snug font-extrabold">{actualite.titre}</DialogTitle>
            {actualite.texte && <DialogDescription className="text-sm leading-relaxed whitespace-pre-line text-foreground-soft">{actualite.texte}</DialogDescription>}
            {actualite.dateLimite && <p className="text-sm font-semibold text-foreground">{t('fiche.actualite.dateLimite', { date: formaterDate(actualite.dateLimite, 'longueSimple') })}</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** La dernière actualité publiée (onglet Aperçu). */
function Actualite({ id }: { id: string }) {
  const actualite = useActualites(id).find((a) => a.statut === 'Publiée')
  return actualite ? <CarteActualite actualite={actualite} /> : null
}

/** Le nombre de points forts montrés d'emblée dans la carte Présentation. */
const ATOUTS_MONTRES = 6

/* --- 1. Aperçu -------------------------------------------------------------- */

/** Une ligne des informations clés (maquette « Fiche IPC ») : l'icône, « Formations : » en gras, la valeur. */
function LigneCleIcone({ icone: Icone, cle, valeur }: { icone: LucideIcon; cle: string; valeur: string | number }) {
  return (
    <div className="flex min-w-0 items-start gap-3 border-b border-border py-2.5 last:border-b-0">
      <Icone className="mt-px size-5 shrink-0 text-primary" aria-hidden />
      <dt className="shrink-0 text-sm font-bold text-foreground">{cle} :</dt>
      <dd className="min-w-0 text-sm [overflow-wrap:anywhere] text-foreground-soft">{valeur}</dd>
    </div>
  )
}

/**
 * Les actions de l'Aperçu (maquette « Fiche IPC », sans la préinscription,
 * masquée) : « Contacter l’établissement » et « Ajouter aux favoris ».
 */
export function ActionsApercu({ id, contacter }: { id: string; contacter?: string }) {
  const { t } = useTranslation('schools')
  return (
    <Carte className="justify-center gap-3">
      {contacter && (
        <Button asChild size="lg" className="w-full">
          <Lien to={contacter}>
            <Phone aria-hidden />
            {t('fiche.aside.contacter')}
            <ArrowRight aria-hidden />
          </Lien>
        </Button>
      )}
      <BoutonFavori id={id} kind="etablissement" className="h-11 w-full" />
    </Carte>
  )
}

/**
 * Onglet « Aperçu » (maquette « Fiche IPC », 2026-12-21) : en haut, la vidéo
 * ou la photo de présentation, la présentation et ses points forts, les
 * informations clés (une icône par ligne) ; puis « Nos principales filières »
 * (leur icône et leur couleur, celles de l'admin) et les actions ; en
 * dernier, ce que la maquette ne montre pas : la dernière actualité et la
 * carte de contact.
 */
export function ApercuEtablissement({ e, formations, ongletFormations, contact, actions }: { e: Etablissement; formations: Formation[]; ongletFormations: string; contact: ReactNode; actions: ReactNode }) {
  const { t } = useTranslation('schools')
  const cours = useCoursDe()
  const iconeFiliere = useIconeFormation()
  // La photo ou la vidéo de présentation (Profil › Médias).
  const media = e.mediaPresentation
  const aActualite = useActualites(e.id).some((a) => a.statut === 'Publiée')
  const [vue, setVue] = useState<number | null>(null)
  const principales = principalesFilieres(formations)
  // Un centre linguistique : des cours, des langues, des attestations.
  const centre = estCentreLinguistique(e.type)
  const atouts = (e.atouts ?? []).filter((a) => a.trim())
  // Beaucoup de points forts : les 6 premiers, puis « Voir les N autres » (la carte ne s'allonge pas sans fin).
  const [tousLesAtouts, setTousLesAtouts] = useState(false)
  const atoutsMontres = tousLesAtouts ? atouts : atouts.slice(0, ATOUTS_MONTRES)
  const diplomes = [...new Set(formations.map((f) => f.diplome))]
  const nom = e.sigle || e.nom
  const nomMedia = t(media?.video ? 'fiche.apercu.video' : 'fiche.apercu.photo', { nom })
  const valeurCours = cours(formations)
  const soirSeul = formations.length > 0 && formations.every((f) => !f.mode.includes('Jour'))
  return (
    <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
      <div className={cn('flex flex-col gap-2 lg:grid lg:items-stretch lg:gap-4', media ? 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.1fr)_minmax(0,0.95fr)]' : 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]')}>
        {media && (
          <>
            {media.video ? (
              <TuileVideo grand legende src={media.src} titre={t('fiche.apercu.decouvrir', { nom })} onClick={() => setVue(0)} className="aspect-[4/3] w-full sm:rounded-lg lg:aspect-auto lg:h-full lg:min-h-[260px]" />
            ) : (
              <TuilePhoto src={media.src} libelle={nomMedia} onClick={() => setVue(0)} className="aspect-[4/3] w-full sm:rounded-lg lg:aspect-auto lg:h-full lg:min-h-[260px]" />
            )}
            <VisionneuseMedias medias={[{ src: media.src, video: media.video, alt: nomMedia }]} index={vue} onClose={() => setVue(null)} />
          </>
        )}
        <Carte className="min-w-0 gap-3">
          <TitreCarte className="flex items-center gap-2">
            <Info className="size-5 shrink-0 text-primary" aria-hidden />
            {t('fiche.apercu.presentation')}
          </TitreCarte>
          <p className="text-sm leading-relaxed [overflow-wrap:anywhere] text-foreground-soft">{e.description}</p>
          {atouts.length > 0 && (
            <ul className="grid gap-2">
              {atoutsMontres.map((a, i) => (
                <li key={`${i}-${a}`} className="flex min-w-0 items-start gap-2.5 text-sm font-semibold [overflow-wrap:anywhere] text-foreground">
                  <CircleCheck className="mt-px size-[18px] shrink-0 fill-success text-card" aria-hidden />
                  <span className="min-w-0">{a}</span>
                </li>
              ))}
            </ul>
          )}
          {atouts.length > ATOUTS_MONTRES && (
            <Button variant="link" size="sm" className="h-auto self-start p-0 text-meta font-bold" aria-expanded={tousLesAtouts} onClick={() => setTousLesAtouts((v) => !v)}>
              {tousLesAtouts ? t('fiche.apercu.atoutsMoins') : t('fiche.apercu.atoutsPlus', { count: atouts.length - ATOUTS_MONTRES })}
            </Button>
          )}
        </Carte>
        <Carte className="min-w-0 gap-1">
          <TitreCarte className="flex items-center gap-2">
            <Building2 className="size-5 shrink-0 text-primary" aria-hidden />
            {t('fiche.apercu.infosCles')}
          </TitreCarte>
          <dl className="flex flex-col">
            <LigneCleIcone icone={GraduationCap} cle={centre ? t('fiche.apercu.cles.nbCours') : t('fiche.apercu.cles.formations')} valeur={formations.length} />
            <LigneCleIcone icone={centre ? Languages : Layers} cle={centre ? t('fiche.apercu.cles.langues') : t('fiche.apercu.cles.filieres')} valeur={principales.length} />
            <LigneCleIcone icone={Award} cle={centre ? t('fiche.apercu.cles.attestations') : t('fiche.apercu.cles.diplomes')} valeur={diplomes.join(', ') || '—'} />
            <LigneCleIcone icone={soirSeul ? Moon : Sun} cle={t('fiche.apercu.cles.cours')} valeur={valeurCours} />
            <LigneCleIcone icone={MapPin} cle={t('fiche.apercu.cles.localisation')} valeur={`${e.ville} – ${e.quartier}`} />
          </dl>
        </Carte>
      </div>
      {(principales.length > 0 || actions) && (
        <div className={cn('flex flex-col gap-2 lg:grid lg:items-stretch lg:gap-4', actions && principales.length > 0 && 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]')}>
          {principales.length > 0 && (
            <Carte>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <TitreCarte className="flex items-center gap-2">
                  <Layers className="size-5 shrink-0 text-primary" aria-hidden />
                  {centre ? t('fiche.apercu.principalesLangues') : t('fiche.apercu.principales')}
                </TitreCarte>
                <Lien to={ongletFormations} className="text-meta font-bold text-primary no-underline hover:underline">
                  {t('fiche.apercu.voirPlus')}
                </Lien>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {principales.map((f) => {
                  const { icone: Icone, pastille } = iconeFiliere(f, formations.find((x) => x.filiere === f)?.domaine)
                  return (
                    <Lien key={f} to={ongletFormations} className={cn('flex min-w-0 flex-col items-center justify-center gap-2 rounded-lg px-2.5 py-4 text-center no-underline transition-shadow hover:shadow-card-hover motion-reduce:transition-none', pastille)}>
                      <Icone className="size-7" aria-hidden />
                      <span className="text-meta leading-tight font-extrabold [overflow-wrap:anywhere] text-foreground">{f}</span>
                    </Lien>
                  )
                })}
              </div>
            </Carte>
          )}
          {actions}
        </div>
      )}
      {(aActualite || contact) && (
        <div className={cn('flex flex-col gap-2 lg:grid lg:items-start lg:gap-4', aActualite && contact && 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]')}>
          {aActualite && (
            <Carte>
              <TitreCarte>{t('fiche.apercu.actualite')}</TitreCarte>
              <Actualite id={e.id} />
            </Carte>
          )}
          {contact}
        </div>
      )}
    </div>
  )
}

/* --- 2. Formations ---------------------------------------------------------- */

type Cours = 'tous' | 'Jour' | 'Soir'

/** Onglet « Formations » : recherche, puces Diplôme et Cours, tri, la liste vers le détail de chaque formation. */
export function FormationsEtablissement({ formations, centre = false }: { formations: Formation[]; /** Un centre linguistique : « Nos cours ». */ centre?: boolean }) {
  const { t } = useTranslation('schools')
  const [q, setQ] = useState('')
  const [diplome, setDiplome] = useState('tous')
  const [cours, setCours] = useState<Cours>('tous')
  const [tri, setTri] = useState<'pertinence' | 'duree'>('pertinence')
  const diplomes = [...new Set(formations.map((f) => f.diplome))]
  const rq = q.trim().toLowerCase()
  const liste = formations.filter((f) => (!rq || `${f.nom} ${f.domaine ?? ''}`.toLowerCase().includes(rq)) && (diplome === 'tous' || f.diplome === diplome) && (cours === 'tous' || f.mode.includes(cours)))
  const triees = tri === 'duree' ? [...liste].sort((a, b) => a.dureeMois - b.dureeMois) : liste
  return (
    <Carte>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <TitreCarte>{centre ? t('fiche.formations.titreCours', { n: formations.length }) : t('fiche.formations.titre', { n: formations.length })}</TitreCarte>
        <MenuTri
          valeur={tri}
          onChange={setTri}
          options={[
            { valeur: 'pertinence', libelle: t('liste.tris.pertinence') },
            { valeur: 'duree', libelle: t('fiche.formations.duree') },
          ]}
        />
      </div>
      <label className="flex h-[38px] items-center gap-2 rounded-sm bg-surface-search px-3 text-muted-foreground focus-within:outline-2 focus-within:outline-ring">
        <Search className="size-4 shrink-0" aria-hidden />
        <Input type="search" value={q} onChange={(ev) => setQ(ev.target.value)} aria-label={t('fiche.formations.chercherAria')} placeholder={t('fiche.formations.chercher')} className="h-auto border-0 bg-transparent px-0 text-sm focus-visible:outline-none" />
      </label>
      <div className="flex flex-col gap-2">
        <RangeePuces libelle={t('fiche.formations.diplome')} largeurLibelle="w-16" valeur={diplome} onChange={setDiplome} options={[{ valeur: 'tous', libelle: t('fiche.formations.tous') }, ...diplomes.map((d) => ({ valeur: d, libelle: d }))]} />
        <RangeePuces<Cours>
          libelle={t('fiche.formations.cours')}
          largeurLibelle="w-16"
          valeur={cours}
          onChange={setCours}
          options={[
            { valeur: 'tous', libelle: t('fiche.formations.tous') },
            { valeur: 'Jour', libelle: t('modes.jour') },
            { valeur: 'Soir', libelle: t('modes.soir') },
          ]}
        />
      </div>
      <ul>
        {triees.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center gap-3 border-t border-border py-3.5">
            <Badge variant="blue">{f.diplome}</Badge>
            <span className="flex min-w-0 flex-[1_1_200px] flex-col gap-0.5">
              <b className="text-ui text-foreground">{f.nom}</b>
              <span className="text-meta text-muted-foreground">{[t('shared.months', { count: f.dureeMois }), t(`modes.${modeKey[f.mode]}`), f.domaine].filter(Boolean).join(' · ')}</span>
            </span>
            <Lien to={ROUTES.training(f.id)} className="text-meta font-bold text-primary no-underline hover:underline">
              {t('fiche.formations.voir')}
            </Lien>
          </li>
        ))}
      </ul>
      {triees.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t('fiche.formations.aucune')}</p>}
    </Carte>
  )
}

/* --- 3. Informations -------------------------------------------------------- */

type Section = 'presentation' | 'admission' | 'calendrier' | 'contact' | 'actualites' | 'documents' | 'faq'

/** Les valeurs distinctes d'une liste, sans les vides. */
const distinctes = (xs: (string | undefined)[]) => [...new Set(xs.map((x) => x?.trim()).filter((x): x is string => !!x))]

/**
 * Onglet « Informations » : les rubriques à la suite ; à gauche (puces sur
 * téléphone), leur sommaire, qui mène à chacune. Rien n'est figé : présentation
 * saisie par l'école (Profil), admission et calendrier repris de
 * ses formations, statut « agréé » si elle a déposé ses accords. Une rubrique
 * sans contenu ne s'affiche pas. `apercu` (sa propre page) : sans « Voir sur la
 * carte » ni « Télécharger ».
 */
export function InformationsEtablissement({ e, formations, apercu = false, visible = { contacts: true, adresse: true, avis: true } }: { e: Etablissement; formations: Formation[]; apercu?: boolean; visible?: VisibiliteFiche }) {
  const { t } = useTranslation('schools')
  const cours = useCoursDe()
  const agree = useAccords(e.id).length > 0
  // Le jour, lu une fois : les dates passées ne comptent plus.
  const [aujourdhui] = useState(() => startOfDay(new Date()))
  const r = (k: Parameters<typeof cleLigne>[0]) => t(cleLigne(k))
  const diplomes = distinctes(formations.map((f) => f.diplome)).join(', ')

  // Admission : ce que disent ses formations.
  const niveaux = distinctes(formations.map((f) => f.niveau))
  const selections = distinctes(formations.map((f) => f.selection))
  const pieces = distinctes(formations.flatMap((f) => f.pieces ?? []))
  // Calendrier : la prochaine date limite d'inscription et la prochaine rentrée de ses formations.
  const prochaine = (dates: (Date | undefined)[]) => dates.filter((d): d is Date => !!d && d >= aujourdhui).sort((x, y) => x.getTime() - y.getTime())[0]
  const limite = prochaine(formations.map((f) => (f.dateLimite ? parseISO(f.dateLimite) : undefined)))
  const rentree = prochaineRentree(formations, aujourdhui)
  const aContact = visible.contacts || visible.adresse

  const sections: Section[] = [
    'presentation',
    ...(niveaux.length || selections.length || pieces.length ? (['admission'] as const) : []),
    ...(limite || rentree ? (['calendrier'] as const) : []),
    ...(aContact ? (['contact'] as const) : []),
    'actualites',
    'documents',
    'faq',
  ]
  const [section, setSection] = useState<Section>('presentation')
  const titre = (s: Section) => (s === 'presentation' ? t('ecoleProfil.informations.presentationTitle') : t(`ecoleProfil.informations.sections.${s}`))
  const aller = (s: Section) => {
    setSection(s)
    document.getElementById(`info-${s}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }
  const rubrique = (s: Section, contenu: ReactNode) =>
    sections.includes(s) && (
      <div id={`info-${s}`} className="flex scroll-mt-4 flex-col gap-2.5">
        <TitreCarte>{titre(s)}</TitreCarte>
        {contenu}
      </div>
    )
  return (
    <Carte className="gap-0 p-0 sm:flex-row sm:items-stretch">
      <nav aria-label={t('fiche.infos.sommaire')} className="flex gap-2 overflow-x-auto px-4 pt-3.5 pb-1 [scrollbar-width:none] sm:sticky sm:top-0 sm:flex-[0_0_230px] sm:flex-col sm:gap-0 sm:self-start sm:overflow-visible sm:border-r sm:border-border sm:px-0 sm:py-3">
        {sections.map((s) => (
          <Button
            key={s}
            variant="ghost"
            aria-current={section === s ? 'true' : undefined}
            onClick={() => aller(s)}
            className={cn(
              'flex-none font-semibold',
              // Téléphone : une puce ; ordinateur : une ligne du sommaire, filet bleu quand elle est choisie.
              'h-8 rounded-full border-border-strong px-3.5 text-meta text-foreground-soft aria-[current=true]:border-foreground aria-[current=true]:bg-foreground aria-[current=true]:text-white max-sm:border',
              'sm:h-auto sm:w-full sm:justify-start sm:rounded-none sm:border-0 sm:border-l-[3px] sm:border-transparent sm:px-3 sm:py-2.5 sm:text-left sm:text-sm sm:whitespace-normal sm:hover:bg-muted sm:aria-[current=true]:border-primary sm:aria-[current=true]:bg-primary-soft sm:aria-[current=true]:text-primary-strong',
            )}
          >
            {t(`ecoleProfil.informations.sections.${s}`)}
          </Button>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col gap-7 p-5">
        {rubrique(
          'presentation',
          <>
            {/* La présentation saisie par l'école (Profil › Informations générales), comme sur l'Aperçu. */}
            <p className="text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line text-foreground-soft">{e.description}</p>
            <TitreCarte niveau={3}>{t('ecoleProfil.informations.general')}</TitreCarte>
            <dl>
              {agree && <LigneInfo cle={t('ecoleProfil.informations.statut')} valeur={t('ecoleProfil.informations.statutValue')} />}
              {e.anneeCreation && <LigneInfo cle={t('ecoleProfil.informations.creation')} valeur={e.anneeCreation} />}
              {diplomes && <LigneInfo cle={t('ecoleProfil.informations.diplomes')} valeur={diplomes} />}
              {formations.length > 0 && <LigneInfo cle={t('ecoleProfil.informations.cours')} valeur={cours(formations)} />}
              {estCentreLinguistique(e.type) ? <LigneInfo cle={t('ecoleProfil.informations.coursLangue')} valeur={t('vignette.cours', { count: formations.length })} /> : <LigneInfo cle={t('ecoleProfil.informations.formations')} valeur={t('vignette.formations', { count: formations.length })} />}
            </dl>
          </>,
        )}
        {rubrique(
          'admission',
          <>
            <dl>
              {niveaux.length > 0 && <LigneInfo cle={r('niveau')} valeur={niveaux.join(', ')} />}
              {selections.length > 0 && <LigneInfo cle={r('selection')} valeur={selections.join(' ; ')} />}
            </dl>
            {pieces.length > 0 && (
              <>
                <TitreCarte niveau={3}>{r('pieces')}</TitreCarte>
                <ul className="flex list-disc flex-col gap-1 pl-5 text-sm [overflow-wrap:anywhere] text-foreground-soft">
                  {pieces.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="text-meta text-muted-foreground">{t('ecoleProfil.informations.admissionNote')}</p>
          </>,
        )}
        {rubrique(
          'calendrier',
          <dl>
            {limite && <LigneInfo cle={r('cloture')} valeur={formaterDate(limite, 'longueSimple')} />}
            {rentree && <LigneInfo cle={r('rentree')} valeur={formaterDate(rentree, 'longueSimple')} />}
          </dl>,
        )}
        {rubrique(
          'contact',
          <>
            <dl>
              {/* Contacts et adresse : seulement si l'établissement les montre (Paramètres › Préférences). */}
              {visible.contacts && <LigneInfo cle={e.whatsapp !== false ? r('telephoneWhatsapp') : r('telephone')} valeur={e.telephone} />}
              {visible.contacts && !!e.autresTelephones?.length && <LigneInfo cle={r('telephone2')} valeur={e.autresTelephones.join(' · ')} />}
              {visible.contacts && <LigneInfo cle={r('email')} valeur={e.email} />}
              {e.siteWeb && (
                <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-border py-3 text-sm">
                  <dt className="text-muted-foreground">{r('site')}</dt>
                  <dd className="min-w-0 text-right font-bold [overflow-wrap:anywhere]">
                    <a href={lienSiteWeb(e.siteWeb)} target="_blank" rel="noreferrer" className="text-primary no-underline hover:underline">
                      {e.siteWeb}
                    </a>
                  </dd>
                </div>
              )}
              {visible.adresse && <LigneInfo cle={r('adresse')} valeur={[e.adresse, e.lieuDit && !e.adresse?.includes(e.lieuDit) ? e.lieuDit : undefined, `${e.quartier}, ${e.ville}`].filter(Boolean).join(' — ')} />}
            </dl>
            {/* La carte de l'adresse ; « Ouvrir dans Google Maps » sauf dans l'aperçu de sa propre page. */}
            {visible.adresse && <CarteLieu quartier={e.quartier} ville={e.ville} position={e.position} lieu={`${e.sigle || e.nom}, ${e.quartier}, ${e.ville}`} lien={!apercu} />}
          </>,
        )}
        {rubrique('actualites', <ActualitesPubliees id={e.id} />)}
        {rubrique('documents', <DocumentsPublies id={e.id} apercu={apercu} />)}
        {rubrique('faq', <FaqPubliee id={e.id} />)}
      </div>
    </Carte>
  )
}

/** Clé d'une ligne des rubriques. */
const cleLigne = (k: keyof (typeof import('@/modules/ecole/etablissements/locales/fr.json'))['ecoleProfil']['informations']['rows']) => `ecoleProfil.informations.rows.${k}` as const

/** Toutes les actualités publiées de l'établissement, de la plus récente à la plus ancienne. */
function ActualitesPubliees({ id }: { id: string }) {
  const { t } = useTranslation('schools')
  const publiees = useActualites(id).filter((a) => a.statut === 'Publiée')
  if (publiees.length === 0) return <p className="text-sm text-muted-foreground">{t('ecoleProfil.informations.contenus.noNews')}</p>
  return (
    <ul className="flex flex-col">
      {publiees.map((a) => (
        <li key={a.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
          <CarteActualite actualite={a} petite />
        </li>
      ))}
    </ul>
  )
}

function DocumentsPublies({ id, apercu = false }: { id: string; apercu?: boolean }) {
  const { t } = useTranslation('schools')
  const documents = useDocuments(id).filter((d) => d.statut === 'Publié')
  const fichiers = useFichiers()
  if (documents.length === 0) return <p className="text-sm text-muted-foreground">{t('ecoleProfil.informations.contenus.noDocuments')}</p>
  return (
    <ul>
      {documents.map((d) => {
        const f = fichiers.find((x) => x.id === d.fichierId)
        return (
          <li key={d.id} className="flex items-center gap-3 border-t border-border py-3 first:border-t-0">
            <Badge variant="red">{d.type}</Badge>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-sm text-foreground">{d.nom}</b>
              <span className="text-meta text-muted-foreground">
                {d.taille} · {d.date}
              </span>
            </span>
            {!apercu && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (!f) return void toast(t('ecoleProfil.informations.contenus.noFile'))
                  telecharger(f.dataUrl, f.nom)
                  void mesurer({ type: 'telechargement', etablissementId: id, documentId: d.id })
                }}
              >
                <Download aria-hidden />
                {t('ecoleProfil.informations.contenus.download')}
              </Button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function FaqPubliee({ id }: { id: string }) {
  const { t } = useTranslation('schools')
  const faq = useFaq(id)
  if (faq.length === 0) return <p className="text-sm text-muted-foreground">{t('ecoleProfil.informations.contenus.noFaq')}</p>
  return (
    <Accordion type="single" collapsible>
      {faq.map((q) => (
        <AccordionItem key={q.id} value={q.id}>
          <AccordionTrigger>{q.q}</AccordionTrigger>
          <AccordionContent>{q.r}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

/* --- 5. Galerie ------------------------------------------------------------- */

/** Onglet « Galerie » : un album par titre (Profil › Médias), dans l'ordre de la liste des titres ; un album s'ouvre dans la visionneuse. */
export function GalerieEtablissement({ e, pour = 'etablissement', titre, intro, vide, lien, max }: { e: Pick<Etablissement, 'id' | 'nom'>; pour?: 'etablissement' | 'auto-ecole'; titre?: string; intro?: string | null; vide?: string; lien?: ReactNode; max?: number }) {
  const { t } = useTranslation('schools')
  const rubriques = useRubriquesGalerie(pour)
  const medias = useMedias(e.id)
  const [ouvert, setOuvert] = useState<string | null>(null)
  // Un album par titre ; un titre retiré de la liste range ses médias dans « Autres ».
  const connus = new Set(rubriques.map((r) => r.id))
  const albums = [
    ...rubriques.map((r) => ({ id: r.id, nom: r.nom, medias: medias.filter((m) => m.rubrique === r.id) })),
    { id: 'autres', nom: t('fiche.galerie.autres'), medias: medias.filter((m) => !connus.has(m.rubrique)) },
  ].filter((a) => a.medias.length > 0)
  const album = albums.find((a) => a.id === ouvert)
  const elements: MediaVisionneuse[] = (album?.medias ?? []).map((m) => ({ src: m.src, alt: album?.nom ?? e.nom, video: m.video }))
  return (
    <Carte>
      {/* `lien` (« Voir la galerie ») à droite du titre ; `max` : les premiers albums seulement (Aperçu). */}
      <div className="flex items-center justify-between gap-2">
        <TitreCarte>{titre ?? t('fiche.galerie.titre')}</TitreCarte>
        {lien}
      </div>
      {intro !== null && <p className="text-sm text-muted-foreground">{intro ?? t('fiche.galerie.intro')}</p>}
      {albums.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">{vide ?? t('fiche.galerie.vide')}</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {albums.slice(0, max).map((a) => {
            const couverture = a.medias.find((m) => !m.video) ?? a.medias[0]!
            return (
              <TuileAlbum
                key={a.id}
                couverture={couverture.src}
                video={couverture.video}
                nom={a.nom}
                nombre={a.medias.length}
                libelle={t('fiche.galerie.album', { nom: a.nom, count: a.medias.length })}
                onClick={() => setOuvert(a.id)}
                className="h-[150px]"
              />
            )
          })}
        </div>
      )}
      <VisionneuseMedias medias={elements} index={album ? 0 : null} onClose={() => setOuvert(null)} />
    </Carte>
  )
}
