import { useTranslation } from 'react-i18next'
import { Award, Building2, Clock, Layers, MapPin } from 'lucide-react'
import { useRegions, useVilles } from '@/data/hooks'
import { EmptyState } from '@/shared/blocs/Etats'
import { pageDe } from '@/shared/utils/pages'
import type { Formation, TypeSlug } from '@/shared/types'
import { useIconeDiplome, useIconeFormation } from '@/shared/hooks/useIconeFormation'
import { PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { CarteVue, ColonneCases, ColonneChoix, GrilleVue, LigneFormation, MiseEnPageVue, TitreVue } from '@/modules/ecole/etablissements/components/liste/Vues'
import { GrilleVignettes, VignetteEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { MODES_COURS, PAR_PAGE, type EcoleResumee, type ModeCours, type VueType } from '@/modules/ecole/etablissements/schoolListing'

/** Ce qu'une page reçoit de la liste : le type, les écoles qui passent les filtres, l'adresse et ses choix. */
export type ProprietesVue = {
  type: TypeSlug
  /** Les écoles du type qui passent les filtres de la barre (sans le texte, que chaque page lit à sa façon). */
  ecoles: EcoleResumee[]
  /** Les mêmes, sans le filtre `cle` : la colonne compte tous ses choix. */
  sauf: (cle: string) => EcoleResumee[]
  /** Aller à une page des résultats. */
  allerPage: (n: number) => void
  /** Le texte de la barre, en minuscules. */
  q: string
  params: URLSearchParams
  /** Un choix de la colonne (dans l'adresse). */
  choisir: (cle: string, valeur: string) => void
  /** Plusieurs choix cochés (les diplômes). */
  cocher: (cle: string, valeurs: string[]) => void
  /** L'adresse d'une page du type avec un choix de plus (les autres filtres gardés). */
  lien: (vue: VueType | '', cle: string, valeur: string) => string
  /** Le texte cherché dans une école (nom, quartier, formations). */
  texteEcole: (e: EcoleResumee) => string
}

/** « 3 IPES », « 2 centres »… */
function useUnites(type: TypeSlug) {
  const { t } = useTranslation('schools')
  const centre = type === 'centres-linguistiques'
  return {
    ecoles: (n: number) => t(`vues.unites.${type}`, { count: n }),
    formations: (n: number) => (centre ? t('vignette.cours', { count: n }) : t('vignette.formations', { count: n })),
    /** « formations » ou « cours », pour la pagination. */
    unite: (n: number) => (centre ? t('vues.uniteCours', { count: n }) : t('vues.uniteFormations', { count: n })),
  }
}

/** Une page de la liste : les écoles d'une région ou d'une ville, paginées. */
function EcolesChoisies({ ecoles, params, allerPage, titre }: { ecoles: EcoleResumee[]; params: URLSearchParams; allerPage: (n: number) => void; titre: string }) {
  const { t } = useTranslation('schools')
  const { page, pages, elements } = pageDe(ecoles, Number(params.get('page') ?? 1), PAR_PAGE)
  return (
    <>
      <TitreVue titre={titre} />
      <GrilleVignettes className="lg:grid-cols-3">
        {elements.map((e) => (
          <VignetteEcole key={e.id} ecole={e} />
        ))}
      </GrilleVignettes>
      <PaginationListe page={page} pages={pages} total={ecoles.length} parPage={PAR_PAGE} unite={t('liste.unite', { count: ecoles.length })} onPage={allerPage} />
    </>
  )
}

/** Rien à montrer avec ces choix. */
function Vide() {
  const { t } = useTranslation('schools')
  return <EmptyState titre={t('liste.vide')} className="rounded-none border-x-0 sm:rounded-lg sm:border-x" />
}

/**
 * « Filières » (maquette, image « Filières des IPES ») : à gauche les domaines
 * de formation, à droite les filières des formations publiées, avec le nombre
 * d'écoles et de formations ; une filière ouvre la liste filtrée sur elle. Un
 * centre linguistique : ses langues.
 */
export function VueFilieres({ type, sauf, q, params, choisir, lien }: ProprietesVue) {
  const { t } = useTranslation('schools')
  const u = useUnites(type)
  const centre = type === 'centres-linguistiques'
  const iconeFiliere = useIconeFormation()
  const domaine = params.get('domaine') ?? ''
  const toutes = sauf('filiere').flatMap((e) => e.formations.map((f) => ({ f, e })))
  // Les domaines : le nombre de filières de chacun.
  const domaines = [...new Set(toutes.map((x) => x.f.domaine ?? '').filter(Boolean))]
    .map((d) => ({ valeur: d, libelle: d, nombre: new Set(toutes.filter((x) => x.f.domaine === d).map((x) => x.f.filiere)).size, ...iconeFiliere(d) }))
    .sort((a, b) => b.nombre - a.nombre || a.libelle.localeCompare(b.libelle))
  const retenues = toutes.filter((x) => x.f.filiere && (!domaine || x.f.domaine === domaine) && (!q || `${x.f.filiere} ${x.f.domaine ?? ''}`.toLowerCase().includes(q)))
  const filieres = [...new Set(retenues.map((x) => x.f.filiere))]
    .map((nom) => {
      const siennes = retenues.filter((x) => x.f.filiere === nom)
      return { nom, ecoles: new Set(siennes.map((x) => x.e.id)).size, formations: siennes.length, ...iconeFiliere(nom, siennes[0]?.f.domaine) }
    })
    .sort((a, b) => b.formations - a.formations || a.nom.localeCompare(b.nom))
  const total = new Set(toutes.map((x) => x.f.filiere).filter(Boolean)).size
  const colonne = <ColonneChoix titre={t(centre ? 'vues.colonnes.langues' : 'vues.colonnes.domaines')} icone={Layers} tous={t(centre ? 'vues.tous.langues' : 'vues.tous.filieres')} valeur={domaine} total={total} groupes={[{ options: domaines }]} onChange={(v) => choisir('domaine', v)} />
  return (
    <MiseEnPageVue colonne={colonne}>
      <TitreVue titre={t(centre ? 'vues.titres.langues' : 'vues.titres.filieres', { count: filieres.length })} />
      {filieres.length === 0 ? (
        <Vide />
      ) : (
        <GrilleVue>
          {filieres.map((x) => (
            <CarteVue key={x.nom} vers={lien('', 'filiere', x.nom)} titre={x.nom} sousTitre={`${u.ecoles(x.ecoles)} · ${u.formations(x.formations)}`} icone={x.icone} pastille={x.pastille} />
          ))}
        </GrilleVue>
      )}
    </MiseEnPageVue>
  )
}

/**
 * « Diplômes » (image « Diplômes des IPES ») : à gauche les niveaux de
 * diplôme, à droite les diplômes avec leur nombre de formations, puis les
 * formations (celles du diplôme choisi). Un centre linguistique : ses
 * attestations.
 */
export function VueDiplomes({ type, sauf, q, params, cocher, lien, allerPage }: ProprietesVue) {
  const { t } = useTranslation('schools')
  const u = useUnites(type)
  const centre = type === 'centres-linguistiques'
  const iconeDiplome = useIconeDiplome(type)
  const coches = params.getAll('diplome')
  const toutes = sauf('diplome').flatMap((e) => e.formations.map((f) => ({ f, e })))
  const diplomes = [...new Set(toutes.map((x) => x.f.diplome))]
    .map((d) => ({ valeur: d, libelle: d, nombre: toutes.filter((x) => x.f.diplome === d).length }))
    .sort((a, b) => b.nombre - a.nombre || a.libelle.localeCompare(b.libelle))
  const formations = toutes.filter((x) => (coches.length === 0 || coches.includes(x.f.diplome)) && (!q || `${x.f.nom} ${x.f.diplome} ${x.e.nom}`.toLowerCase().includes(q)))
  const { page, pages, elements } = pageDe(formations, Number(params.get('page') ?? 1), PAR_PAGE)
  const montres = diplomes.filter((d) => coches.length === 0 || coches.includes(d.valeur))
  const colonne = <ColonneCases titre={t(centre ? 'vues.colonnes.attestations' : 'vues.colonnes.niveaux')} icone={Award} tous={t(centre ? 'vues.tous.attestations' : 'vues.tous.diplomes')} valeurs={coches} total={toutes.length} groupes={[{ options: diplomes }]} onChange={(v) => cocher('diplome', v)} />
  return (
    <MiseEnPageVue colonne={colonne}>
      <TitreVue titre={t(centre ? 'vues.titres.attestations' : 'vues.titres.diplomes', { n: montres.length })} />
      <GrilleVue>
        {montres.map((d) => (
          <CarteVue key={d.valeur} vers={lien('diplomes', 'diplome', d.valeur)} titre={d.libelle} sousTitre={u.formations(d.nombre)} {...iconeDiplome(d.valeur)} />
        ))}
      </GrilleVue>
      <TitreVue titre={centre ? t('vues.titres.cours', { count: formations.length }) : t('vues.titres.formations', { count: formations.length })} />
      {formations.length === 0 ? (
        <Vide />
      ) : (
        <>
          <ul className="flex flex-col gap-2.5 px-4 sm:px-0">
            {elements.map(({ f, e }) => (
              <LigneFormation key={f.id} formation={f} ecole={e} />
            ))}
          </ul>
          <PaginationListe page={page} pages={pages} total={formations.length} parPage={PAR_PAGE} unite={u.unite(formations.length)} onPage={allerPage} />
        </>
      )}
    </MiseEnPageVue>
  )
}

/**
 * « Régions » (image « IPES par Région ») : à gauche les régions et leur
 * nombre d'écoles, à droite leurs photos ; une région choisie montre ses
 * écoles.
 */
export function VueRegions({ type, ecoles, sauf, q, params, choisir, lien, texteEcole, allerPage }: ProprietesVue) {
  const { t } = useTranslation('schools')
  const u = useUnites(type)
  const regions = useRegions()
  const region = params.get('region') ?? ''
  const lues = ecoles.filter((e) => !q || texteEcole(e).includes(q))
  const toutes = sauf('region').filter((e) => !q || texteEcole(e).includes(q))
  const options = [...new Set(toutes.map((e) => e.region).filter(Boolean))]
    .map((r) => ({ valeur: r, libelle: r, nombre: toutes.filter((e) => e.region === r).length }))
    .sort((a, b) => b.nombre - a.nombre || a.libelle.localeCompare(b.libelle))
  const colonne = <ColonneChoix titre={t('vues.colonnes.regions', { n: options.length })} icone={MapPin} tous={t('vues.tous.regions')} valeur={region} total={toutes.length} groupes={[{ options }]} onChange={(v) => choisir('region', v)} />
  return (
    <MiseEnPageVue colonne={colonne}>
      {lues.length === 0 ? (
        <Vide />
      ) : region ? (
        <EcolesChoisies ecoles={lues} params={params} allerPage={allerPage} titre={t('liste.etablissements', { count: lues.length })} />
      ) : (
        <>
          <TitreVue titre={t('liste.etablissements', { count: lues.length })} />
          <GrilleVue photos>
            {options.map((o) => (
              <CarteVue key={o.valeur} vers={lien('regions', 'region', o.valeur)} titre={o.libelle} sousTitre={u.ecoles(o.nombre)} image={regions.find((r) => r.nom === o.valeur)?.image} />
            ))}
          </GrilleVue>
        </>
      )}
    </MiseEnPageVue>
  )
}

/**
 * « Villes » (image « IPES par Villes ») : à gauche les villes rangées par
 * région, à droite leurs photos avec leur région ; une ville choisie montre
 * ses écoles.
 */
export function VueVilles({ type, ecoles, sauf, q, params, cocher, lien, texteEcole, allerPage }: ProprietesVue) {
  const { t } = useTranslation('schools')
  const u = useUnites(type)
  const villes = useVilles()
  const regions = useRegions()
  const villesCochees = params.getAll('ville')
  const lues = ecoles.filter((e) => !q || texteEcole(e).includes(q))
  const toutes = sauf('ville').filter((e) => !q || texteEcole(e).includes(q))
  const options = [...new Set(toutes.map((e) => e.ville))]
    .map((v) => ({ valeur: v, libelle: v, nombre: toutes.filter((e) => e.ville === v).length, region: toutes.find((e) => e.ville === v)?.region ?? '' }))
    .sort((a, b) => b.nombre - a.nombre || a.libelle.localeCompare(b.libelle))
  const groupes = [...new Set(options.map((o) => o.region))]
    .map((r) => ({ titre: r, nombre: options.filter((o) => o.region === r).reduce((n, o) => n + o.nombre, 0), options: options.filter((o) => o.region === r) }))
    .sort((a, b) => b.nombre - a.nombre || a.titre.localeCompare(b.titre))
  const photo = (v: string, r: string) => villes.find((x) => x.nom === v)?.image ?? regions.find((x) => x.nom === r)?.image
  const colonne = <ColonneCases titre={t('vues.colonnes.villes')} icone={Building2} tous={t('vues.tous.villes')} valeurs={villesCochees} total={toutes.length} groupes={groupes} onChange={(v) => cocher('ville', v)} />
  return (
    <MiseEnPageVue colonne={colonne}>
      {lues.length === 0 ? (
        <Vide />
      ) : villesCochees.length ? (
        <EcolesChoisies ecoles={lues} params={params} allerPage={allerPage} titre={t('liste.etablissements', { count: lues.length })} />
      ) : (
        <>
          <TitreVue titre={t('vues.titres.villes', { count: options.length })} />
          <GrilleVue photos>
            {options.map((o) => (
              <CarteVue key={o.valeur} vers={lien('villes', 'ville', o.valeur)} titre={o.libelle} sousTitre={u.ecoles(o.nombre)} image={photo(o.valeur, o.region)} badge={o.region} />
            ))}
          </GrilleVue>
        </>
      )}
    </MiseEnPageVue>
  )
}

/**
 * « Cours (Jour/Soir) » (image « IPES – Cours (Jour/Soir) ») : à gauche le
 * mode de cours (de jour, du soir, jour et soir), à droite les formations,
 * une par ligne. Pas de frais (refusés).
 */
export function VueCours({ type, ecoles, q, params, cocher, allerPage }: ProprietesVue) {
  const { t } = useTranslation('schools')
  const u = useUnites(type)
  const modes = params.getAll('mode')
  const toutes = ecoles.flatMap((e) => e.formations.map((f) => ({ f, e }))).filter((x) => !q || `${x.f.nom} ${x.f.filiere} ${x.e.nom}`.toLowerCase().includes(q))
  const options = (Object.keys(MODES_COURS) as ModeCours[])
    .map((m) => ({ valeur: m, libelle: t(`vues.modes.${MODES_COURS[m].cle}`), nombre: toutes.filter((x) => x.f.mode === m).length, icone: MODES_COURS[m].icone, pastille: MODES_COURS[m].couleur }))
    .filter((o) => o.nombre > 0)
  const formations: { f: Formation; e: EcoleResumee }[] = toutes.filter((x) => modes.length === 0 || modes.includes(x.f.mode))
  const { page, pages, elements } = pageDe(formations, Number(params.get('page') ?? 1), PAR_PAGE)
  const colonne = <ColonneCases titre={t('vues.colonnes.modes')} icone={Clock} tous={t('vues.tous.modes')} valeurs={modes} total={toutes.length} groupes={[{ options }]} onChange={(v) => cocher('mode', v)} />
  return (
    <MiseEnPageVue colonne={colonne}>
      <TitreVue titre={type === 'centres-linguistiques' ? t('vues.titres.cours', { count: formations.length }) : t('vues.titres.formations', { count: formations.length })} />
      {formations.length === 0 ? (
        <Vide />
      ) : (
        <>
          <ul className="flex flex-col gap-2.5 px-4 sm:px-0">
            {elements.map(({ f, e }) => (
              <LigneFormation key={f.id} formation={f} ecole={e} />
            ))}
          </ul>
          <PaginationListe page={page} pages={pages} total={formations.length} parPage={PAR_PAGE} unite={u.unite(formations.length)} onPage={allerPage} />
        </>
      )}
    </MiseEnPageVue>
  )
}
