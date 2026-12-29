import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowUpDown, BriefcaseBusiness, ChevronDown, Layers, MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { useCandidaturesCompte, useNomsDomaines, type OffreResumee } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { BandeauApercu } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { ChampFiltre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { BandeauEntreprise, ColonneEntreprise } from '@/modules/emploi/candidat/components/BlocsEntreprise'
import { VignetteOffre } from '@/modules/emploi/candidat/components/VignetteOffre'
import { PAR_PAGE_OFFRES } from '@/modules/emploi/candidat/candidatListing'
import { EmptyState } from '@/shared/blocs/Etats'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { tabTriggerClasses } from '@/shared/shadcn/tabs'
import type { Entreprise, TypeContrat } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { CONTRATS } from '@/shared/utils/emploi'
import { pageDe } from '@/shared/utils/pages'
import { simplifier } from '@/shared/utils/recherche'
import { ROUTES } from '@/shared/utils/routes'

/** Les filtres de la page, gardés dans l'adresse. */
const FILTRES = ['metier', 'ville', 'domaine', 'tri'] as const

/**
 * « Toutes les opportunités de l’entreprise » (image du client, 2026-12-29) :
 * l'entreprise en bandeau, ses offres en cours par type (Toutes, Emplois,
 * Stages, Contrats d’apprentissage, avec leur nombre), les filtres Métier
 * recherché, Localisation, Domaine et « Trier par » (dans un panneau « Filtres »
 * sur téléphone), les offres en lignes (celles de la liste des offres), 10 par
 * page ; à droite « À propos de l’entreprise » et « Bon à savoir ».
 */
export function OpportunitesEntreprise({ entreprise: e, offres, pays, apercu }: { entreprise: Entreprise; offres: OffreResumee[]; pays?: string; apercu: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'pageEntreprise' })
  const { t: tl } = useTranslation('candidat', { keyPrefix: 'liste' })
  const { account } = useSession()
  const nomsDomaines = useNomsDomaines()
  const envoyees = new Set(useCandidaturesCompte(account?.id).filter((c) => c.statut !== 'retiree').map((c) => c.offreId))
  const [params, setParams] = useParametresRecherche()
  const [filtresOuverts, setFiltresOuverts] = useState(false)

  const typeParam = params.get('type')
  const type = CONTRATS.find((c) => c === typeParam)
  const metier = params.get('metier') ?? ''
  const ville = params.get('ville') ?? ''
  const domaine = params.get('domaine') ?? ''
  const tri = params.get('tri') === 'limite' ? 'limite' : ''

  const changer = (cle: 'type' | (typeof FILTRES)[number] | 'page', valeur: string) =>
    setParams(
      (p) => {
        if (valeur) p.set(cle, valeur)
        else p.delete(cle)
        if (cle !== 'page') p.delete('page')
        return p
      },
      { replace: true },
    )
  const effacer = () =>
    setParams(
      (p) => {
        for (const f of FILTRES) p.delete(f)
        p.delete('page')
        return p
      },
      { replace: true },
    )

  // Les offres qui répondent aux filtres (sans le type, pour compter chaque onglet).
  const cherche = simplifier(metier)
  const filtrees = offres.filter((o) => (!cherche || simplifier([o.titre, ...o.competences].join(' ')).includes(cherche)) && (!ville || o.ville === ville) && (!domaine || o.domaines.includes(domaine)))
  const liste = filtrees.filter((o) => !type || o.contrat === type).toSorted((a, b) => (tri === 'limite' ? a.dateLimite.localeCompare(b.dateLimite) : b.le.localeCompare(a.le)))
  const { page, pages, elements } = pageDe(liste, Number(params.get('page') ?? 1), PAR_PAGE_OFFRES)
  const actifs = FILTRES.some((f) => params.get(f))

  const villes = [...new Set(offres.map((o) => o.ville))].toSorted((a, b) => a.localeCompare(b))
  const domaines = [...new Set(offres.flatMap((o) => o.domaines))]
  const onglets: { valeur: TypeContrat | ''; libelle: string; n: number }[] = [
    { valeur: '', libelle: t('toutes', { n: filtrees.length }), n: filtrees.length },
    ...CONTRATS.map((c) => ({ valeur: c, libelle: t(`opportunites.onglets.${c}`, { n: filtrees.filter((o) => o.contrat === c).length }), n: filtrees.filter((o) => o.contrat === c).length })),
  ]

  return (
    <>
      {apercu && <BandeauApercu retour={ROUTES.entreprise.root} />}
      <Ariane className="px-4 pt-3 sm:px-0 sm:pt-0" items={[{ label: tl('ariane'), to: apercu ? undefined : ROUTES.emploi }, { label: e.nom, to: ROUTES.entrepriseEmploi(e.id) }, { label: t('opportunites.fil') }]} />
      <div className="flex items-center gap-3 px-4 sm:px-0">
        <span className="grid size-11 shrink-0 place-items-center rounded-md bg-primary-tint text-primary">
          <BriefcaseBusiness className="size-6" aria-hidden />
        </span>
        <h1 className="text-titre-sm leading-tight font-extrabold tracking-[-0.01em] text-foreground lg:text-titre">{t('opportunites.titre')}</h1>
      </div>

      <div className="grid gap-2 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-2 sm:gap-3">
          <BandeauEntreprise entreprise={e} pays={pays} />

          {/* Les types d'offre, avec leur nombre (`?type=`) ; ils défilent de côté sur téléphone. */}
          <nav aria-label={t('typesAria')} className="flex gap-6 overflow-x-auto border-b border-border px-4 [scrollbar-width:none] sm:px-1">
            {onglets.map((o) => {
              const actif = (type ?? '') === o.valeur
              return (
                <Button key={o.valeur || 'toutes'} type="button" variant="ghost" data-state={actif ? 'active' : undefined} aria-pressed={actif} onClick={() => changer('type', o.valeur)} className={cn(tabTriggerClasses, 'rounded-none border-x-0 border-t-0 px-1 hover:bg-transparent')}>
                  {o.libelle}
                </Button>
              )
            })}
          </nav>

          <Button type="button" variant="outline" className="mx-4 bg-card sm:hidden" aria-expanded={filtresOuverts} onClick={() => setFiltresOuverts((v) => !v)}>
            <SlidersHorizontal aria-hidden />
            {t('opportunites.filtres')}
            <ChevronDown className={cn('transition-transform motion-reduce:transition-none', filtresOuverts && 'rotate-180')} aria-hidden />
          </Button>
          <div role="search" aria-label={t('opportunites.filtresAria')} className={cn('flex-col gap-2.5 border-y border-border bg-card p-3 sm:flex sm:rounded-lg sm:border', filtresOuverts ? 'flex' : 'hidden')}>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
              <label className="flex h-12 min-w-0 items-center gap-2.5 rounded-sm border border-input bg-card px-3 text-muted-foreground focus-within:border-ring focus-within:outline-2 focus-within:outline-ring">
                <Search className="size-5 shrink-0" aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <b className="text-sm font-bold text-foreground">{t('opportunites.metier')}</b>
                  <Input type="search" value={metier} onChange={(ev) => changer('metier', ev.target.value)} placeholder={t('opportunites.metierExemple')} className="h-auto border-0 bg-transparent p-0 text-meta focus-visible:outline-none" />
                </span>
              </label>
              <ChampFiltre icone={MapPin} libelle={t('localisation')} tous={t('opportunites.toutesLocalisations')} valeur={ville} groupes={[{ options: villes.map((v) => ({ valeur: v, libelle: v, nombre: offres.filter((o) => o.ville === v).length })) }]} onChange={(v) => changer('ville', v)} />
              <ChampFiltre icone={Layers} libelle={t('opportunites.domaine')} tous={t('opportunites.tousDomaines')} valeur={domaine} groupes={[{ options: domaines.map((d) => ({ valeur: d, libelle: nomsDomaines([d])[0] ?? d, nombre: offres.filter((o) => o.domaines.includes(d)).length })) }]} onChange={(v) => changer('domaine', v)} />
              <ChampFiltre icone={ArrowUpDown} libelle={t('opportunites.trier')} tous={t('opportunites.recentes')} valeur={tri} groupes={[{ options: [{ valeur: 'limite', libelle: t('opportunites.limite') }] }]} onChange={(v) => changer('tri', v)} />
            </div>
            {actifs && (
              <Button type="button" variant="link" className="self-end px-1.5" onClick={effacer}>
                <RotateCcw aria-hidden />
                {t('opportunites.effacer')}
              </Button>
            )}
          </div>

          {liste.length === 0 ? (
            <EmptyState
              titre={offres.length === 0 ? t('aucune') : t('opportunites.aucune')}
              texte={offres.length === 0 ? t('aucuneTexte') : t('opportunites.aucuneTexte')}
              action={
                actifs ? (
                  <Button variant="outline" onClick={effacer}>
                    {t('opportunites.effacer')}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <h2 className="sr-only">{t('opportunites.resultats', { count: liste.length })}</h2>
              <div className="flex flex-col gap-2.5 px-3 sm:px-0">
                {elements.map((o) => (
                  <VignetteOffre key={o.id} offre={o} envoyee={envoyees.has(o.id)} />
                ))}
              </div>
              <PaginationListe page={page} pages={pages} total={liste.length} parPage={PAR_PAGE_OFFRES} unite={tl('unite', { count: liste.length })} onPage={(n) => changer('page', n > 1 ? String(n) : '')} />
            </>
          )}
        </div>
        <ColonneEntreprise entreprise={e} pays={pays} apercu={apercu} />
      </div>
    </>
  )
}
