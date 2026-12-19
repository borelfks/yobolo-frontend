import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/shared/blocs/Etats'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Button } from '@/shared/shadcn/button'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { Building2, Clock, GraduationCap, Languages, Layers, MapPin } from 'lucide-react'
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
  type FiltreEtablissement,
  type GenreEcole,
} from '@/modules/ecole/etablissements/schoolListing'
import { isTypeSlug } from '@/modules/ecole/etablissements/schoolTypes'
import type { TypeSlug } from '@/shared/types'

/**
 * Liste d'un type d'établissement (planches « IPES / CFP / Autres : liste ») :
 * un seul gabarit. En-tête (titre, types), puis la barre de filtres de la
 * maquette (pages 18 à 20) : texte, Région, Ville, Filière (Langue pour un
 * centre linguistique), Niveau / Diplôme (Attestation), Cours (Jour/Soir) ;
 * pas de frais. Nombre de résultats et tri, vignettes, pagination. Filtres,
 * tri et page sont dans l'adresse (un choix par filtre).
 */
export function TypeListing() {
  const { type, tab } = useParams({ strict: false })
  if (!isTypeSlug(type)) return <Navigate to={ROUTES.schools} replace />
  // Les anciens onglets (filières, diplômes, régions…) n'existent plus : la liste les remplace.
  if (tab) return <Navigate to={ROUTES.schoolType(type)} replace />
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SquelettePageListe />}>
        <ListeType type={type} />
      </ChargementDonnees>
    </div>
  )
}

function ListeType({ type }: { type: TypeSlug }) {
  const { t } = useTranslation('schools')
  const ecoles = useEcolesResumees()
  const [params, setParams] = useParametresRecherche()
  const selection = lireSelection(params, FILTRES_ETABLISSEMENTS)
  const qBrut = params.get('q') ?? ''
  const q = qBrut.trim().toLowerCase()
  const tri = parmi(params.get('tri'), TRIS_ETABLISSEMENTS)
  const tous = ecoles.filter((e) => e.genre === type)
  const nombres = Object.fromEntries((['ipes', 'cfp', 'centres-linguistiques', 'autres', 'auto'] as GenreEcole[]).map((g) => [g, ecoles.filter((e) => e.genre === g).length])) as Record<GenreEcole, number>
  const passe = (e: (typeof tous)[number], sauf?: FiltreEtablissement) =>
    passeFiltres((f) => valeursEtablissement(e, f), selection, FILTRES_ETABLISSEMENTS, sauf) &&
    (!q || [e.nom, e.sigle, e.quartier, e.ville, ...e.formations.flatMap((f) => [f.nom, f.domaine ?? ''])].join(' ').toLowerCase().includes(q))
  const liste = trierEtablissements(tous.filter((e) => passe(e)), tri)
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
  const toutEffacer = () => modifier((p) => [...FILTRES_ETABLISSEMENTS, 'q'].forEach((k) => p.delete(k)))
  const aFiltres = FILTRES_ETABLISSEMENTS.some((f) => selection[f].length > 0) || Boolean(q)

  const centre = type === 'centres-linguistiques'
  const libelleOption = (f: FiltreEtablissement, v: string) => (f === 'cours' ? t(`liste.cours.${v as 'jour' | 'soir'}`) : v)
  const options = (f: FiltreEtablissement) =>
    optionsDuFiltre(tous, f, valeursEtablissement, (e) => passe(e, f))
      .filter((o) => o.nombre > 0 || selection[f].includes(o.valeur))
      .map((o) => ({ ...o, libelle: libelleOption(f, o.valeur) }))
      .sort((a, b) => (f === 'cours' ? a.valeur.localeCompare(b.valeur) : f === 'region' ? a.libelle.localeCompare(b.libelle) : b.nombre - a.nombre || a.libelle.localeCompare(b.libelle)))
  // Un centre linguistique : « Langue » et « Attestation » à la place de « Filière » et « Niveau / Diplôme ».
  const icones = { region: MapPin, ville: Building2, filiere: centre ? Languages : Layers, diplome: GraduationCap, cours: Clock }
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
    }
  })

  return (
    <>
      <Ariane items={[{ label: t('ui.ariane.ecole'), to: ROUTES.schools }, { label: t(`liste.titres.${type}`) }]} />
      <EnteteListe
        titre={t(`liste.titres.${type}`)}
        intro={t(`liste.intros.${type}`)}
        genre={type}
        nombres={nombres}
        recherche={<BarreFiltres texte={qBrut} placeholder={t(`liste.rechercheType.${type}`)} filtres={filtres} onTexte={(v) => choisir('q', v)} onFiltre={choisir} onEffacer={toutEffacer} actifs={aFiltres} />}
      />
      <BarreResultats
        texte={resultats}
        tri={{
          valeur: tri,
          options: TRIS_ETABLISSEMENTS.map((v) => ({ valeur: v, libelle: t(`liste.tris.${v}`) })),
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
          <PaginationListe
            page={page}
            pages={pages}
            total={liste.length}
            parPage={PAR_PAGE}
            unite={t('liste.unite', { count: liste.length })}
            onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))}
          />
        </>
      )}
    </>
  )
}
