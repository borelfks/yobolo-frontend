import { useTranslation } from 'react-i18next'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import type { PermisCode } from '@/shared/types'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { Building2, CarFront, Map as IconeQuartier, MapPin } from 'lucide-react'
import { EnteteListe } from '@/modules/ecole/etablissements/components/liste/EnteteListe'
import { BarreFiltres, type FiltreBarre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { BarreResultats, PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { GrilleVignettes, SquelettePageListe, VignetteEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { useEcolesResumees } from '@/modules/ecole/etablissements/hooks/useEcolesResumees'
import { FILTRES_AUTO_ECOLES, lireSelection, optionsDuFiltre, PAR_PAGE, parmi, passeFiltres, TRIS_AUTO_ECOLES, trierAutoEcoles, valeursAutoEcole, type FiltreAutoEcole } from '@/modules/ecole/etablissements/schoolListing'
import { FiltresAutoEcoles } from '@/modules/ecole/auto-ecoles/components/liste/FiltresAutoEcoles'
import { MiseEnPageVue } from '@/modules/ecole/etablissements/components/liste/Vues'
import { ICONES_PERMIS } from '@/modules/ecole/auto-ecoles/autoEcolePermis'

/**
 * La liste des auto-écoles (planche « Auto-écoles ») : le même gabarit que
 * les listes d'établissements ; ses filtres comme la maquette (page 34) : la
 * barre du haut (le nom de l'auto-école et « Rechercher », puis Permis,
 * Région, Ville, Quartier) et, à gauche, « Affiner la recherche » (les permis
 * à cocher, plusieurs possibles). Filtres, tri et page sont dans l'adresse.
 */
export function AutoEcoles() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SquelettePageListe />}>
        <ListeAutoEcoles />
      </ChargementDonnees>
    </div>
  )
}

function ListeAutoEcoles() {
  const { t } = useTranslation('driving-schools')
  const ecoles = useEcolesResumees()
  const [params, setParams] = useParametresRecherche()
  const selection = lireSelection(params, FILTRES_AUTO_ECOLES)
  const tri = parmi(params.get('tri'), TRIS_AUTO_ECOLES)
  const qBrut = params.get('q') ?? ''
  const q = qBrut.trim().toLowerCase()
  const tous = ecoles.filter((e) => e.genre === 'auto')
  const passe = (e: (typeof tous)[number], sauf?: FiltreAutoEcole) =>
    passeFiltres((f) => valeursAutoEcole(e, f), selection, FILTRES_AUTO_ECOLES, sauf) && (!q || [e.nom, e.quartier, e.ville, ...e.permis.map((c) => `permis ${c}`)].join(' ').toLowerCase().includes(q))
  const liste = trierAutoEcoles(
    tous.filter((e) => passe(e)),
    tri,
  )
  const { page, pages, elements } = pageDe(liste, Number(params.get('page') ?? 1), PAR_PAGE)
  const resultats = t('liste.resultats', { count: liste.length })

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
  const toutEffacer = () => modifier((p) => [...FILTRES_AUTO_ECOLES, 'q'].forEach((k) => p.delete(k)))
  const aFiltres = FILTRES_AUTO_ECOLES.some((f) => selection[f].length > 0) || !!q

  // Plusieurs permis cochés dans « Affiner la recherche » (`?permis=A&permis=B`).
  const cocher = (f: FiltreAutoEcole, valeurs: string[]) =>
    modifier((p) => {
      p.delete(f)
      valeurs.forEach((v) => p.append(f, v))
    })
  const libelleOption = (f: FiltreAutoEcole, v: string) => (f === 'permis' ? t('liste.optionPermis', { code: v, nom: t(`permis.${v as PermisCode}.name`) }) : v)
  const options = (f: FiltreAutoEcole) =>
    optionsDuFiltre(tous, f, valeursAutoEcole, (e) => passe(e, f))
      .filter((o) => o.nombre > 0 || selection[f].includes(o.valeur))
      .map((o) => ({ ...o, libelle: libelleOption(f, o.valeur), icone: f === 'permis' ? ICONES_PERMIS[o.valeur as PermisCode] : undefined }))
      // Les permis dans l'ordre A → E ; les villes et les quartiers, les plus fournis d'abord.
      .sort((a, b) => (f === 'ville' || f === 'quartier' ? b.nombre - a.nombre || a.libelle.localeCompare(b.libelle) : a.valeur.localeCompare(b.valeur)))
  const icones = { region: MapPin, ville: Building2, quartier: IconeQuartier, permis: CarFront }
  const filtres: FiltreBarre[] = FILTRES_AUTO_ECOLES.map((f) => ({
    cle: f,
    icone: icones[f],
    libelle: t(`liste.filtres.${f}`),
    tous: t(`liste.tous.${f}`),
    valeur: selection[f][0] ?? '',
    // Plusieurs permis cochés à gauche : leurs codes sous le libellé.
    resume: selection[f].length > 1 ? selection[f].join(', ') : undefined,
    groupes: [{ options: options(f) }],
    recherche: f === 'ville' ? t('liste.chercherVille') : f === 'quartier' ? t('liste.chercherQuartier') : undefined,
  }))

  return (
    <>
      <Ariane items={[{ label: t('common.crumbs.school'), to: ROUTES.schools }, { label: t('liste.titre') }]} />
      <EnteteListe
        titre={t('liste.titre')}
        intro={t('liste.intro')}
        sansTypes
        recherche={<BarreFiltres texte={qBrut} placeholder={t('liste.recherche')} filtres={filtres} onTexte={(v) => choisir('q', v)} onFiltre={choisir} onEffacer={toutEffacer} actifs={aFiltres} />}
      />
      <MiseEnPageVue
        colonne={
          <FiltresAutoEcoles
            permis={options('permis')}
            coches={selection.permis}
            total={tous.filter((e) => passe(e, 'permis')).length}
            onPermis={(v) => cocher('permis', v)}
            onReinitialiser={toutEffacer}
          />
        }
      >
        <BarreResultats
          texte={resultats}
          tri={{
            valeur: tri,
            options: TRIS_AUTO_ECOLES.map((v) => ({ valeur: v, libelle: t(`liste.tris.${v}`) })),
            onChange: (v) => modifier((p) => (v === 'pertinence' ? p.delete('tri') : p.set('tri', v))),
          }}
        />
        {liste.length === 0 ? (
          <EmptyState
            titre={t('liste.vide')}
            className="rounded-none border-x-0 sm:rounded-lg sm:border-x"
            action={
              <Button variant="secondary" onClick={toutEffacer}>
                {t('liste.reinitialiser')}
              </Button>
            }
          />
        ) : (
          <>
            <GrilleVignettes className="lg:grid-cols-3">
              {elements.map((e) => (
                <VignetteEcole key={e.id} ecole={e} />
              ))}
            </GrilleVignettes>
            <PaginationListe page={page} pages={pages} total={liste.length} parPage={PAR_PAGE} unite={t('liste.unite', { count: liste.length })} onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))} />
          </>
        )}
      </MiseEnPageVue>
    </>
  )
}
