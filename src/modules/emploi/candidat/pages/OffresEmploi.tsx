import { useTranslation } from 'react-i18next'
import { BriefcaseBusiness, Layers, LayoutGrid, MapPin } from 'lucide-react'
import { useCandidaturesCompte, useOffresResumees, type OffreResumee } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import type { FiltreBarre, GroupeFiltre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { GrilleFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { SquelettePageListe } from '@/modules/ecole/etablissements/components/Vignette'
import { optionsDuFiltre, passeFiltres } from '@/modules/ecole/etablissements/schoolListing'
import { estContrat, FILTRES_OFFRES, PAR_PAGE_OFFRES, trierOffres, valeurPays, valeurRegion, valeursOffre, valeurVille, type FiltreOffre } from '@/modules/emploi/candidat/candidatListing'
import { AideEmploi } from '@/modules/emploi/candidat/components/AideEmploi'
import { ParcoursVerifie } from '@/modules/emploi/candidat/components/ParcoursVerifie'
import { BandeauOffres, TitreOffres, TypesOffres } from '@/modules/emploi/candidat/components/EnteteOffres'
import { RechercheOffres, type ChoixOffres } from '@/modules/emploi/candidat/components/RechercheOffres'
import { SqueletteOffres, VignetteOffre } from '@/modules/emploi/candidat/components/VignetteOffre'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import type { TypeContrat } from '@/shared/types'
import { useIconeFormation } from '@/shared/hooks/useIconeFormation'
import { useMotsClesFilieres } from '@/shared/hooks/useMotsClesFilieres'
import { CONTRATS } from '@/shared/utils/emploi'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

/**
 * Les offres d'emploi d'une personne, organisées comme l'image du client
 * (2026-12-24) dans le style de la page École : en haut le titre et sa photo,
 * les types d'offre en cartes, la recherche (Localisation : Pays · Région ·
 * Ville, Filières, Domaine, Métier, « Rechercher ») ; puis « Offres en cours » et leur nombre,
 * les offres en lignes (« Voir l’offre »), la pagination ; à droite
 * « Aide YIBOLO ». Tout est dans l'adresse.
 */
export function OffresEmploi() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SquelettePageListe liste={<SqueletteOffres />} />}>
        <ListeOffres />
      </ChargementDonnees>
    </div>
  )
}

function ListeOffres() {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste' })
  const offres = useOffresResumees()
  const iconeFiliere = useIconeFormation()
  // Un domaine se trouve aussi par ses métiers et mots liés (2026-12-28).
  const motsDomaine = useMotsClesDomaines()
  // Une filière se trouve aussi par ses spécialités, ses options et son domaine (2026-12-28).
  const motsCles = useMotsClesFilieres()
  const [params, setParams] = useParametresRecherche()
  const choix = Object.fromEntries(FILTRES_OFFRES.map((f) => [f, params.get(f) ?? ''])) as ChoixOffres
  const contratParam = params.get('contrat')
  // La liste s'ouvre sur les emplois (image du client) ; `?contrat=Stage` ou `Apprentissage` pour les autres.
  const contrat: TypeContrat = estContrat(contratParam, CONTRATS) ? contratParam : 'Emploi'
  const { account } = useSession()
  const envoyees = new Set(useCandidaturesCompte(account?.id).filter((c) => c.statut !== 'retiree').map((c) => c.offreId))

  const enSelection = (c: ChoixOffres) => Object.fromEntries(FILTRES_OFFRES.map((f) => [f, c[f] ? [c[f]] : []])) as Record<FiltreOffre, string[]>
  const passe = (o: OffreResumee, c: ChoixOffres, sauf?: FiltreOffre) => passeFiltres((f) => valeursOffre(o, f), enSelection(c), FILTRES_OFFRES, sauf)
  const duContrat = offres.filter((o) => o.contrat === contrat)
  const liste = trierOffres(duContrat.filter((o) => passe(o, choix)))
  const { page, pages, elements } = pageDe(liste, Number(params.get('page') ?? 1), PAR_PAGE_OFFRES)

  const modifier = (maj: (p: URLSearchParams) => void) =>
    setParams((p) => {
      maj(p)
      p.delete('page')
      return p
    })
  const rechercher = (c: ChoixOffres) => modifier((p) => FILTRES_OFFRES.forEach((f) => (c[f] ? p.set(f, c[f]) : p.delete(f))))
  const toutEffacer = () => modifier((p) => FILTRES_OFFRES.forEach((f) => p.delete(f)))

  // Un lieu choisi s'écrit avec ce qui le contient, comme l'image (« Cameroun · Littoral · Douala »).
  const cheminLieu = (lieu: string) => {
    const [nature, nom] = [lieu.slice(0, 2), lieu.slice(2)]
    const o = duContrat.find((x) => (nature === 'v:' ? x.ville : nature === 'r:' ? x.region : x.pays) === nom)
    if (!o || nature === 'p:') return undefined
    return [o.pays, o.region, nature === 'v:' ? o.ville : undefined].filter(Boolean).join(' · ')
  }
  // Les champs de la recherche, pour les choix en cours : chaque option avec le nombre d'offres qui passent les autres choix.
  const champs = (c: ChoixOffres): FiltreBarre[] => {
    const options = (f: FiltreOffre) => optionsDuFiltre(duContrat, f, valeursOffre, (o) => passe(o, c, f))
    const nombres = new Map(options('lieu').map((o) => [o.valeur, o.nombre]))
    const pays = [...new Set(duContrat.flatMap((o) => o.pays ?? []))].toSorted((a, b) => a.localeCompare(b))
    const regions = [...new Set(duContrat.map((o) => o.region))].toSorted((a, b) => a.localeCompare(b))
    const lieux: GroupeFiltre[] = [
      { titre: t('groupes.pays'), options: pays.map((p) => ({ valeur: valeurPays(p), libelle: p, nombre: nombres.get(valeurPays(p)) })) },
      { titre: t('groupes.regions'), options: regions.map((r) => ({ valeur: valeurRegion(r), libelle: r, nombre: nombres.get(valeurRegion(r)) })) },
      ...regions.map((r) => ({
        titre: r,
        options: [...new Set(duContrat.filter((o) => o.region === r).map((o) => o.ville))].toSorted((a, b) => a.localeCompare(b)).map((v) => ({ valeur: valeurVille(v), libelle: v, nombre: nombres.get(valeurVille(v)) })),
      })),
    ]
    const parNombre = (f: FiltreOffre) => options(f).toSorted((a, b) => b.nombre - a.nombre || a.valeur.localeCompare(b.valeur))
    return [
      { cle: 'lieu', icone: MapPin, libelle: t('filtres.lieu'), tous: t('tous.lieu'), aide: t('aide.lieu'), valeur: c.lieu, groupes: lieux, recherche: t('chercher.lieu'), resume: cheminLieu(c.lieu) },
      { cle: 'filiere', icone: Layers, libelle: t('filtres.filiere'), tous: t('tous.filiere'), valeur: c.filiere, groupes: [{ options: parNombre('filiere').map((o) => ({ ...o, libelle: o.valeur, motsCles: motsCles(o.valeur), ...iconeFiliere(o.valeur) })) }], recherche: t('chercher.filiere') },
      { cle: 'domaine', icone: LayoutGrid, libelle: t('filtres.domaine'), tous: t('tous.domaine'), valeur: c.domaine, groupes: [{ options: parNombre('domaine').map((o) => ({ ...o, libelle: o.valeur, motsCles: motsDomaine(o.valeur) })) }], recherche: t('chercher.domaine') },
      { cle: 'metier', icone: BriefcaseBusiness, libelle: t('filtres.metier'), tous: t('tous.metier'), valeur: c.metier, groupes: [{ options: parNombre('metier').map((o) => ({ ...o, libelle: o.valeur })) }], recherche: t('chercher.metier') },
    ]
  }

  // Les types d'offre : Emplois sans paramètre (la liste s'ouvre dessus), les autres avec `?contrat=`.
  const versContrat = (c: TypeContrat) => {
    const p = new URLSearchParams(params)
    p.delete('page')
    if (c === 'Emploi') p.delete('contrat')
    else p.set('contrat', c)
    const s = p.toString()
    return s ? `${ROUTES.emploi}?${s}` : ROUTES.emploi
  }

  return (
    <>
      <BandeauOffres type={contrat} />
      <TypesOffres actif={contrat} vers={versContrat} />
      <RechercheOffres key={FILTRES_OFFRES.map((f) => choix[f]).join('|')} choix={choix} champs={champs} onRechercher={rechercher} onEffacer={toutEffacer} />
      <GrilleFiche
        aside={
          <>
            {/* Les contrats d'apprentissage : « Parcours vérifié » au-dessus de l'aide (image du client). */}
            {contrat === 'Apprentissage' && <ParcoursVerifie />}
            <AideEmploi />
          </>
        }
      >
        <TitreOffres type={contrat} nombre={liste.length} />
        {liste.length === 0 ? (
          <EmptyState
            titre={t('vide')}
            className="rounded-none border-x-0 sm:rounded-lg sm:border-x"
            action={
              <Button variant="secondary" onClick={toutEffacer}>
                {t('reinitialiser')}
              </Button>
            }
          />
        ) : (
          <>
            <div className="flex flex-col gap-2.5 px-3 sm:px-0">
              {elements.map((o) => (
                <VignetteOffre key={o.id} offre={o} envoyee={envoyees.has(o.id)} />
              ))}
            </div>
            <PaginationListe
              page={page}
              pages={pages}
              total={liste.length}
              parPage={PAR_PAGE_OFFRES}
              unite={t('unite', { count: liste.length })}
              onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))}
            />
          </>
        )}
      </GrilleFiche>
    </>
  )
}
