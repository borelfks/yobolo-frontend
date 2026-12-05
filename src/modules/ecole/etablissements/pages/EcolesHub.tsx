import { useTranslation } from 'react-i18next'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonZone } from '@/shared/blocs/Squelettes'
import { Skeleton } from '@/shared/shadcn/skeleton'
import { RechercheEcole, RangeeEcole, VideEcole, type ChoixEcole } from '@/modules/ecole/etablissements/components/Ecole'
import { SqueletteVignettes } from '@/modules/ecole/etablissements/components/Vignette'
import { useEcolesResumees } from '@/modules/ecole/etablissements/hooks/useEcolesResumees'
import { parPertinence, type GenreEcole } from '@/modules/ecole/etablissements/schoolListing'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { ROUTES } from '@/shared/utils/routes'

const RANGEES: { genre: GenreEcole; lien: string }[] = [
  { genre: 'ipes', lien: ROUTES.schoolType('ipes') },
  { genre: 'cfp', lien: ROUTES.schoolType('cfp') },
  { genre: 'centres-linguistiques', lien: ROUTES.schoolType('centres-linguistiques') },
  { genre: 'autres', lien: ROUTES.schoolType('autres') },
  { genre: 'auto', lien: ROUTES.drivingSchools },
]

/**
 * École (planches « École ») : la recherche (texte, type, domaine, diplôme, ville, recherches fréquentes)
 * puis une rangée par type : IPES, CFP, Autres établissements, Auto-écoles,
 * avec leurs 4 premières vignettes ; une recherche montre tous les résultats.
 * La recherche est dans l'adresse (`?q=…&type=…&domaine=…&diplome=…&ville=…`).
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

/** Les clés de la recherche gardées dans l'adresse. */
const CLES = ['q', 'type', 'domaine', 'diplome', 'ville'] as const

function ContenuEcole() {
  const { t } = useTranslation('schools')
  const ecoles = useEcolesResumees()
  const [params, setParams] = useParametresRecherche()
  const choix: ChoixEcole = { q: params.get('q') ?? '', type: params.get('type') ?? '', domaine: params.get('domaine') ?? '', diplome: params.get('diplome') ?? '', ville: params.get('ville') ?? '' }
  const changer = (cle: keyof ChoixEcole, valeur: string) =>
    setParams(
      (p) => {
        if (valeur) p.set(cle, valeur)
        else p.delete(cle)
        return p
      },
      { replace: true },
    )
  const rq = choix.q.trim().toLowerCase()
  const cherche = CLES.some((c) => !!choix[c].trim())
  // Le texte cherché : le nom, le quartier et la ville, les formations (nom, domaine, diplôme, « cours du soir »), les permis.
  const texte = (e: (typeof ecoles)[number]) =>
    [e.nom, e.sigle, e.quartier, e.ville, ...e.formations.flatMap((f) => [f.nom, f.domaine ?? '', f.diplome, f.mode === 'Jour' ? '' : t('ecole.coursDuSoir')]), ...e.permis.map((c) => t('ecole.permisCode', { code: c }))].join(' ').toLowerCase()
  const passe = (e: (typeof ecoles)[number]) =>
    (!choix.type || e.genre === choix.type) &&
    (!choix.ville || e.ville === choix.ville) &&
    (!choix.domaine || e.formations.some((f) => f.domaine === choix.domaine)) &&
    (!choix.diplome || e.formations.some((f) => f.diplome === choix.diplome)) &&
    (!rq || texte(e).includes(rq))
  const trie = (l: string[]) => [...new Set(l.filter(Boolean))].sort((a, b) => a.localeCompare(b)).map((v) => ({ valeur: v, libelle: v }))
  const formations = ecoles.flatMap((e) => e.formations)
  const options = {
    type: RANGEES.map((r) => ({ valeur: r.genre, libelle: t(`ecole.titres.${r.genre}`) })),
    domaine: trie(formations.map((f) => f.domaine ?? '')),
    diplome: trie(formations.map((f) => f.diplome)),
    ville: trie(ecoles.map((e) => e.ville)),
  }
  // Les recherches fréquentes : leur libellé dans la langue choisie, et le mot cherché tel qu'il est dans les données (en français).
  const frequentes = [
    { libelle: t('ecole.frequentesListe.bts'), valeur: 'BTS' },
    { libelle: t('ecole.frequentesListe.licence'), valeur: 'Licence' },
    { libelle: t('ecole.frequentesListe.soir'), valeur: t('ecole.coursDuSoir') },
    { libelle: t('ecole.frequentesListe.informatique'), valeur: 'Informatique' },
    { libelle: t('ecole.frequentesListe.comptabilite'), valeur: 'Comptabilité' },
    { libelle: t('ecole.frequentesListe.permisB'), valeur: t('ecole.permisCode', { code: 'B' }) },
  ]
  const rangees = RANGEES.map((r) => {
    const tous = ecoles.filter((e) => e.genre === r.genre)
    const trouves = tous.filter(passe).sort(parPertinence)
    return { ...r, tous, trouves }
  })
  return (
    <>
      <RechercheEcole choix={choix} options={options} frequentes={frequentes} onChange={changer} />
      {rangees.map((r) => r.trouves.length > 0 && <RangeeEcole key={r.genre} genre={r.genre} lien={r.lien} tous={r.tous} montres={cherche ? r.trouves : r.trouves.slice(0, 4)} cherche={cherche} />)}
      {rangees.every((r) => r.trouves.length === 0) && (
        <VideEcole
          titre={t('ecole.vide', { q: choix.q.trim() || [choix.domaine, choix.diplome, choix.ville].filter(Boolean).join(', ') })}
          onEffacer={() =>
            setParams(
              (p) => {
                CLES.forEach((c) => p.delete(c))
                return p
              },
              { replace: true },
            )
          }
        />
      )}
    </>
  )
}

/** Squelette de la page École : la recherche puis deux rangées de vignettes. */
function SquelettePageEcole() {
  return (
    <SkeletonZone className="gap-2 sm:gap-4">
      <div className="flex flex-wrap gap-2.5 border-b border-border bg-card px-4 py-3.5 sm:rounded-lg sm:border sm:p-4">
        <Skeleton className="h-6 w-52 flex-[1_1_100%]" />
        <Skeleton className="h-11 flex-[1_1_100%]" />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-11 flex-[1_1_100%] sm:flex-[1_1_0]" />
        ))}
        <Skeleton className="h-11 w-full rounded-full sm:w-32" />
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-3.5 border-y border-border bg-card py-4 sm:rounded-lg sm:border">
          <div className="flex flex-col gap-2 px-4">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-3.5 w-56" />
          </div>
          <div className="sm:px-4">
            <SqueletteVignettes />
          </div>
        </div>
      ))}
    </SkeletonZone>
  )
}
