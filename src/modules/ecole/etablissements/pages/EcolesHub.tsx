import { useTranslation } from 'react-i18next'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonZone } from '@/shared/blocs/Squelettes'
import { Separator } from '@/shared/shadcn/separator'
import { Skeleton } from '@/shared/shadcn/skeleton'
import { CarrouselEcoles, RechercheEcole, VideEcole, type ChoixEcole } from '@/modules/ecole/etablissements/components/Ecole'
import { BarreResultats, PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { GrilleVignettes, SqueletteVignettes, VignetteEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { useEcolesResumees } from '@/modules/ecole/etablissements/hooks/useEcolesResumees'
import { aLaUne, dansLeLieu, GENRES_ECOLE, lieuxDesEcoles, lireLieu, PAR_PAGE_ECOLE, parmi, TRIS_ECOLES, trierEcoles, type EcoleResumee, type GenreEcole } from '@/modules/ecole/etablissements/schoolListing'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { pageDe } from '@/shared/utils/pages'

/**
 * École : la recherche (texte, localisation, type d'école, recherches
 * fréquentes), le nombre d'établissements trouvés et le tri ; puis, sans
 * filtre, une rangée qui défile avec les meilleures écoles de chaque type, et
 * en dessous toutes les autres, mélangées, sans séparation par type (demande
 * du client du 2026-12-19). Tout est dans l'adresse (`?q=&lieu=&type=&tri=&page=`).
 */
export function EcolesHub() {
  const { t } = useTranslation('schools')
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-4 sm:px-4 sm:pt-6 sm:pb-10">
      {/* La planche n'a pas de titre visible : il est lu par les lecteurs d'écran. */}
      <h1 className="sr-only">{t('ui.ariane.ecole')}</h1>
      <ChargementDonnees fallback={<SquelettePageEcole />}>
        <ContenuEcole />
      </ChargementDonnees>
    </div>
  )
}

function ContenuEcole() {
  const { t } = useTranslation('schools')
  const ecoles = useEcolesResumees()
  const [params, setParams] = useParametresRecherche()
  const q = params.get('q') ?? ''
  const valeurLieu = params.get('lieu') ?? ''
  const lieu = lireLieu(valeurLieu)
  const typeLu = params.get('type') ?? ''
  const type: GenreEcole | '' = (GENRES_ECOLE as string[]).includes(typeLu) ? (typeLu as GenreEcole) : ''
  const tri = parmi(params.get('tri'), TRIS_ECOLES)
  const modifier = (maj: (p: URLSearchParams) => void) =>
    setParams(
      (p) => {
        maj(p)
        p.delete('page')
        return p
      },
      { replace: true },
    )
  const changer = (cle: keyof ChoixEcole | 'tri', valeur: string) =>
    modifier((p) => {
      if (valeur) p.set(cle, valeur)
      else p.delete(cle)
    })

  const rq = q.trim().toLowerCase()
  // Le texte cherché : le nom, le quartier et la ville, les formations (nom, domaine, diplôme, « cours du soir »), les permis.
  const texte = (e: EcoleResumee) =>
    [e.nom, e.sigle, e.quartier, e.ville, e.region, ...e.formations.flatMap((f) => [f.nom, f.domaine ?? '', f.diplome, f.mode === 'Jour' ? '' : t('ecole.coursDuSoir')]), ...e.permis.map((c) => t('ecole.permisCode', { code: c }))].join(' ').toLowerCase()
  const passe = (e: EcoleResumee) => (!type || e.genre === type) && (!lieu || dansLeLieu(e, lieu)) && (!rq || texte(e).includes(rq))
  const resultats = ecoles.filter(passe)
  const filtre = !!(type || lieu || rq)
  // Les recherches fréquentes : leur libellé dans la langue choisie, et le mot cherché tel qu'il est dans les données (en français).
  const frequentes = [
    { libelle: t('ecole.frequentesListe.bts'), valeur: 'BTS' },
    { libelle: t('ecole.frequentesListe.licence'), valeur: 'Licence' },
    { libelle: t('ecole.frequentesListe.soir'), valeur: t('ecole.coursDuSoir') },
    { libelle: t('ecole.frequentesListe.informatique'), valeur: 'Informatique' },
    { libelle: t('ecole.frequentesListe.comptabilite'), valeur: 'Comptabilité' },
    { libelle: t('ecole.frequentesListe.permisB'), valeur: t('ecole.permisCode', { code: 'B' }) },
  ]

  // Sans filtre : les meilleures écoles de chaque type défilent en tête ; le reste suit, mélangé.
  const une = filtre ? [] : aLaUne(ecoles)
  const enTete = new Set(une.map((e) => `${e.genre}-${e.id}`))
  const reste = trierEcoles(
    resultats.filter((e) => !enTete.has(`${e.genre}-${e.id}`)),
    tri,
  )
  const { page, pages, elements } = pageDe(reste, Number(params.get('page') ?? 1), PAR_PAGE_ECOLE)

  return (
    <>
      <RechercheEcole choix={{ q, lieu: valeurLieu, type }} lieux={lieuxDesEcoles(ecoles)} frequentes={frequentes} onChange={changer} />
      {resultats.length === 0 ? (
        <VideEcole
          titre={t('ecole.vide')}
          onEffacer={() =>
            modifier((p) => {
              for (const c of ['q', 'lieu', 'type']) p.delete(c)
            })
          }
        />
      ) : (
        <section aria-labelledby="ecole-resultats" className="flex flex-col gap-3">
          <BarreResultats
            id="ecole-resultats"
            texte={t('ecole.trouves', { count: resultats.length })}
            tri={{ valeur: tri, options: TRIS_ECOLES.map((v) => ({ valeur: v, libelle: t(`liste.tris.${v}`) })), onChange: (v) => changer('tri', v === TRIS_ECOLES[0] ? '' : v) }}
          />
          {page === 1 && une.length > 0 && (
            <>
              <CarrouselEcoles ecoles={une} />
              {/* Un trait sépare la rangée qui défile des autres écoles. */}
              {elements.length > 0 && <Separator className="mx-4 my-2 w-auto sm:mx-0" />}
            </>
          )}
          {elements.length > 0 && (
            <GrilleVignettes>
              {elements.map((e) => (
                <VignetteEcole key={`${e.genre}-${e.id}`} ecole={e} />
              ))}
            </GrilleVignettes>
          )}
          {(filtre || pages > 1) && (
            <PaginationListe
              page={page}
              pages={pages}
              total={reste.length}
              parPage={PAR_PAGE_ECOLE}
              unite={t('liste.unite', { count: reste.length })}
              onPage={(n) =>
                setParams((p) => {
                  if (n > 1) p.set('page', String(n))
                  else p.delete('page')
                  return p
                })
              }
            />
          )}
        </section>
      )}
    </>
  )
}

/** Squelette de la page École : la recherche, la ligne des résultats, puis les vignettes. */
function SquelettePageEcole() {
  return (
    <SkeletonZone className="gap-2 sm:gap-4">
      <div className="flex flex-wrap gap-2.5 border-b border-border bg-card px-4 py-3.5 sm:rounded-lg sm:border sm:p-4">
        <Skeleton className="h-6 w-52 flex-[1_1_100%]" />
        <Skeleton className="h-11 flex-[1_1_100%]" />
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-11 flex-[1_1_100%] sm:flex-[1_1_0]" />
        ))}
        <Skeleton className="h-11 w-full rounded-full sm:w-32" />
      </div>
      <Skeleton className="mx-4 h-5 w-56 sm:mx-0.5" />
      <SqueletteVignettes nombre={8} />
    </SkeletonZone>
  )
}
