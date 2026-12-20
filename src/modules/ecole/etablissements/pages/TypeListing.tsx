import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/shared/blocs/Etats'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Button } from '@/shared/shadcn/button'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'
import { Award, BookOpen, Building2, Clock, GraduationCap, Languages, LayoutGrid, Layers, MapPin, Users, type LucideIcon } from 'lucide-react'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { CartesLiens, type CarteLien } from '@/modules/ecole/etablissements/components/liste/CartesLiens'
import { VueCours, VueDiplomes, VueFilieres, VueRegions, VueVilles, type ProprietesVue } from '@/modules/ecole/etablissements/components/liste/VuesType'
import { EnteteListe } from '@/modules/ecole/etablissements/components/liste/EnteteListe'
import { BarreFiltres, type FiltreBarre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { BarreResultats, PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { GrilleVignettes, SquelettePageListe, VignetteEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { useEcolesResumees } from '@/modules/ecole/etablissements/hooks/useEcolesResumees'
import {
  FILTRES_ETABLISSEMENTS,
  lireSelection,
  optionsDuFiltre,
  PAR_PAGE,
  parmi,
  passeFiltres,
  TRIS_ETABLISSEMENTS,
  trierEtablissements,
  valeursEtablissement,
  VUES_TYPE,
  type EcoleResumee,
  type FiltreEtablissement,
  type VueType,
} from '@/modules/ecole/etablissements/schoolListing'
import { useIconeFormation } from '@/shared/hooks/useIconeFormation'
import { isTypeSlug } from '@/modules/ecole/etablissements/schoolTypes'
import type { TypeSlug } from '@/shared/types'

/**
 * Liste d'un type d'établissement (planches « IPES / CFP / Autres : liste ») :
 * un seul gabarit. En-tête (titre, types), puis la barre de filtres de la
 * maquette (pages 18 à 20) : texte, Région, Ville, Filière (Langue pour un
 * centre linguistique), Niveau / Diplôme (Attestation), Cours (Jour/Soir) ;
 * pas de frais. Les autres types n'y apparaissent plus : à leur place, la
 * rangée de la maquette (la liste, Filières, Diplômes, Régions, Villes,
 * Cours (Jour/Soir)), chacune une page du type (`/ecoles/ipes/filieres`…).
 * Filtres, tri et page sont dans l'adresse (un choix par filtre).
 */
export function TypeListing() {
  const { type, tab } = useParams({ strict: false })
  if (!isTypeSlug(type)) return <Navigate to={ROUTES.schools} replace />
  // Une page inconnue ramène à la liste.
  if (tab && !(VUES_TYPE as readonly string[]).includes(tab)) return <Navigate to={ROUTES.schoolType(type)} replace />
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SquelettePageListe />}>
        <ListeType type={type} vue={(tab as VueType | undefined) ?? ''} />
      </ChargementDonnees>
    </div>
  )
}

/** L'icône de la première carte : celle du type (comme sur la page École). */
const ICONE_TYPE: Record<TypeSlug, LucideIcon> = {
  ipes: GraduationCap,
  cfp: Users,
  'centres-linguistiques': Languages,
  autres: LayoutGrid,
}

function ListeType({ type, vue }: { type: TypeSlug; vue: VueType | '' }) {
  const { t } = useTranslation('schools')
  const ecoles = useEcolesResumees()
  const iconeFiliere = useIconeFormation()
  const [params, setParams] = useParametresRecherche()
  const selection = lireSelection(params, FILTRES_ETABLISSEMENTS)
  const qBrut = params.get('q') ?? ''
  const q = qBrut.trim().toLowerCase()
  const tri = parmi(params.get('tri'), TRIS_ETABLISSEMENTS)
  const tous = ecoles.filter((e) => e.genre === type)
  const texteEcole = (e: EcoleResumee) => [e.nom, e.sigle, e.quartier, e.ville, ...e.formations.flatMap((f) => [f.nom, f.domaine ?? ''])].join(' ').toLowerCase()
  const passeFiltresSeuls = (e: EcoleResumee, sauf?: string) => passeFiltres((f) => valeursEtablissement(e, f), selection, FILTRES_ETABLISSEMENTS, sauf as FiltreEtablissement | undefined)
  const passe = (e: EcoleResumee, sauf?: FiltreEtablissement) => passeFiltresSeuls(e, sauf) && (!q || texteEcole(e).includes(q))
  const liste = trierEtablissements(
    tous.filter((e) => passe(e)),
    tri,
  )
  const { page, pages, elements } = pageDe(liste, Number(params.get('page') ?? 1), PAR_PAGE)
  const resultats = t('liste.etablissements', { count: liste.length })

  const modifier = (maj: (p: URLSearchParams) => void) =>
    setParams((p) => {
      maj(p)
      p.delete('page')
      return p
    })
  const choisir = (f: string, valeur: string) =>
    modifier((p) => {
      if (valeur) p.set(f, valeur)
      else p.delete(f)
    })
  const toutEffacer = () => modifier((p) => [...FILTRES_ETABLISSEMENTS, 'q', 'domaine', 'mode'].forEach((k) => p.delete(k)))
  const allerPage = (n: number) =>
    setParams((p) => {
      if (n > 1) p.set('page', String(n))
      else p.delete('page')
      return p
    })
  // L'adresse d'une page du type, les filtres gardés (sans la page de résultats ni le choix propre à la page quittée).
  const adresse = (v: VueType | '', maj?: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(params)
    for (const k of ['page', 'domaine', 'mode']) p.delete(k)
    maj?.(p)
    const recherche = p.toString()
    return `${ROUTES.schoolType(type, v || undefined)}${recherche ? `?${recherche}` : ''}`
  }
  const aFiltres = FILTRES_ETABLISSEMENTS.some((f) => selection[f].length > 0) || Boolean(q)

  const centre = type === 'centres-linguistiques'
  const libelleOption = (f: FiltreEtablissement, v: string) => (f === 'cours' ? t(`liste.cours.${v as 'jour' | 'soir'}`) : v)
  // Le domaine de chaque filière (pour son icône quand son nom ne suffit pas).
  const domaineDe = new Map(tous.flatMap((e) => e.formations.map((f) => [f.filiere, f.domaine ?? ''] as const)))
  const options = (f: FiltreEtablissement) =>
    optionsDuFiltre(tous, f, valeursEtablissement, (e) => passe(e, f))
      .filter((o) => o.nombre > 0 || selection[f].includes(o.valeur))
      .map((o) => ({ ...o, libelle: libelleOption(f, o.valeur), ...(f === 'filiere' ? iconeFiliere(o.valeur, domaineDe.get(o.valeur)) : {}) }))
      .sort((a, b) => (f === 'cours' ? a.valeur.localeCompare(b.valeur) : f === 'region' ? a.libelle.localeCompare(b.libelle) : b.nombre - a.nombre || a.libelle.localeCompare(b.libelle)))
  // Un centre linguistique : « Langue » et « Attestation » à la place de « Filière » et « Niveau / Diplôme ».
  const icones = {
    region: MapPin,
    ville: Building2,
    filiere: centre ? Languages : Layers,
    diplome: GraduationCap,
    cours: Clock,
  }
  const filtres: FiltreBarre[] = FILTRES_ETABLISSEMENTS.map((f) => {
    const cle = centre && f === 'filiere' ? 'langue' : centre && f === 'diplome' ? 'attestation' : f
    return {
      cle: f,
      icone: icones[f],
      libelle: t(`liste.filtres.${cle}`),
      tous: t(`liste.tous.${cle}`),
      valeur: selection[f][0] ?? '',
      groupes: [{ options: options(f) }],
      recherche: cle === 'cours' || cle === 'region' ? undefined : t(`liste.chercher.${cle}`),
      // Plusieurs diplômes cochés dans la page « Diplômes » : le champ les résume.
      resume: selection[f].length > 1 ? selection[f].map((v) => libelleOption(f, v)).join(', ') : undefined,
    }
  })

  const cartes: CarteLien[] = [
    {
      cle: 'liste',
      libelle: t(`ui.genresCourts.${type}`),
      nombre: tous.length,
      icone: ICONE_TYPE[type],
      pastille: 'bg-primary-tint text-primary',
      vers: adresse(''),
      actif: !vue,
    },
    {
      cle: 'filieres',
      libelle: t(centre ? 'vues.cartes.langues' : 'vues.cartes.filieres'),
      icone: centre ? BookOpen : Layers,
      pastille: 'bg-tone-violet-soft text-tone-violet',
      vers: adresse('filieres'),
      actif: vue === 'filieres',
    },
    {
      cle: 'diplomes',
      libelle: t(centre ? 'vues.cartes.attestations' : 'vues.cartes.diplomes'),
      icone: Award,
      pastille: 'bg-tone-teal-soft text-tone-teal',
      vers: adresse('diplomes'),
      actif: vue === 'diplomes',
    },
    {
      cle: 'regions',
      libelle: t('vues.cartes.regions'),
      icone: MapPin,
      pastille: 'bg-tone-orange-soft text-tone-orange',
      vers: adresse('regions'),
      actif: vue === 'regions',
    },
    {
      cle: 'villes',
      libelle: t('vues.cartes.villes'),
      icone: Building2,
      pastille: 'bg-success-soft text-success',
      vers: adresse('villes'),
      actif: vue === 'villes',
    },
    {
      cle: 'cours',
      libelle: t('vues.cartes.cours'),
      icone: Clock,
      pastille: 'bg-tone-pink-soft text-tone-pink',
      vers: adresse('cours'),
      actif: vue === 'cours',
    },
  ]
  const proprietes: ProprietesVue = {
    type,
    ecoles: tous.filter((e) => passeFiltresSeuls(e)),
    sauf: (cle) => tous.filter((e) => passeFiltresSeuls(e, cle)),
    allerPage,
    q,
    params,
    choisir,
    cocher: (cle, valeurs) =>
      modifier((p) => {
        p.delete(cle)
        valeurs.forEach((v) => p.append(cle, v))
      }),
    lien: (v, cle, valeur) => adresse(v, (p) => p.set(cle, valeur)),
    texteEcole,
  }
  const titreVue = vue ? t(`vues.cartes.${centre && vue === 'filieres' ? 'langues' : centre && vue === 'diplomes' ? 'attestations' : vue}`) : ''

  return (
    <>
      <Ariane
        items={[
          { label: t('ui.ariane.ecole'), to: ROUTES.schools },
          {
            label: t(`liste.titres.${type}`),
            to: vue ? adresse('') : undefined,
          },
          ...(vue ? [{ label: titreVue }] : []),
        ]}
      />
      <EnteteListe
        titre={t(`liste.titres.${type}`)}
        intro={t(`liste.intros.${type}`)}
        haut={<CartesLiens cartes={cartes} aria={t('vues.aria')} className="sm:px-4" />}
        recherche={<BarreFiltres texte={qBrut} placeholder={t(`liste.rechercheType.${type}`)} filtres={filtres} onTexte={(v) => choisir('q', v)} onFiltre={choisir} onEffacer={toutEffacer} actifs={aFiltres} />}
      />
      {vue === 'filieres' && <VueFilieres {...proprietes} />}
      {vue === 'diplomes' && <VueDiplomes {...proprietes} />}
      {vue === 'regions' && <VueRegions {...proprietes} />}
      {vue === 'villes' && <VueVilles {...proprietes} />}
      {vue === 'cours' && <VueCours {...proprietes} />}
      {!vue && (
        <>
          <BarreResultats
            texte={resultats}
            tri={{
              valeur: tri,
              options: TRIS_ETABLISSEMENTS.map((v) => ({
                valeur: v,
                libelle: t(`liste.tris.${v}`),
              })),
              onChange: (v) => modifier((p) => (v === 'pertinence' ? p.delete('tri') : p.set('tri', v))),
            }}
          />
          {liste.length === 0 ? (
            <EmptyState
              titre={t('liste.vide')}
              className="rounded-none border-x-0 sm:rounded-lg sm:border-x"
              action={
                <Button variant="secondary" onClick={toutEffacer}>
                  {t('ui.reinitialiser')}
                </Button>
              }
            />
          ) : (
            <>
              <GrilleVignettes>
                {elements.map((e) => (
                  <VignetteEcole key={e.id} ecole={e} />
                ))}
              </GrilleVignettes>
              <PaginationListe page={page} pages={pages} total={liste.length} parPage={PAR_PAGE} unite={t('liste.unite', { count: liste.length })} onPage={allerPage} />
            </>
          )}
        </>
      )}
    </>
  )
}
