import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCandidaturesCompte, useOffresResumees, useProfilPro, type OffreResumee } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { EnteteListe, RangeePilules } from '@/modules/ecole/etablissements/components/liste/EnteteListe'
import { FiltreBascule, FiltreListe } from '@/modules/ecole/etablissements/components/liste/FiltreListe'
import { RechercheListe } from '@/modules/ecole/etablissements/components/liste/RechercheListe'
import { BarreResultats, PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { GrilleFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { SquelettePageListe } from '@/modules/ecole/etablissements/components/Vignette'
import { lireSelection, optionsDuFiltre, parmi, passeFiltres } from '@/modules/ecole/etablissements/schoolListing'
import { estContrat, FILTRES_OFFRES, PAR_PAGE_OFFRES, texteOffre, TRIS_OFFRES, trierOffres, valeursOffre, type FiltreOffre } from '@/modules/emploi/candidat/candidatListing'
import { EspaceEmploi } from '@/modules/emploi/candidat/components/EspaceEmploi'
import { FenetrePostuler } from '@/modules/emploi/candidat/components/FenetrePostuler'
import { SqueletteOffres, VignetteOffre } from '@/modules/emploi/candidat/components/VignetteOffre'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { CONTRATS, EXPERIENCES, MODES_TRAVAIL, NIVEAUX_ETUDES } from '@/shared/utils/emploi'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Les offres d'emploi d'une personne (canevas « Emploi : les offres ») : le
 * gabarit des listes d'écoles. Contrats en pilules, recherche, filtres Ville,
 * Domaine, Niveau d’études, Expérience, Mode de travail, Salaire indiqué ;
 * nombre d'offres et tri ; les offres en lignes, avec « Postuler maintenant »
 * pour une personne (la fenêtre de la fiche) ; pagination. Tout est dans
 * l'adresse. À droite, pour une personne, « Mon espace emploi » (ordinateur).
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

/** L'ordre des options d'un filtre à liste fermée (niveaux, expériences, modes). */
const ORDRES: Partial<Record<FiltreOffre, readonly string[]>> = { niveau: NIVEAUX_ETUDES, experience: EXPERIENCES, mode: MODES_TRAVAIL }

function ListeOffres() {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const offres = useOffresResumees()
  const [params, setParams] = useParametresRecherche()
  const selection = lireSelection(params, FILTRES_OFFRES)
  const contratParam = params.get('contrat')
  const contrat = estContrat(contratParam, CONTRATS) ? contratParam : null
  const salaire = params.get('salaire') === '1'
  const qBrut = params.get('q') ?? ''
  const q = qBrut.trim().toLowerCase()
  const tri = parmi(params.get('tri'), TRIS_OFFRES)
  const { account } = useSession()
  // Seule une personne postule ; une école lit les offres (décision du 2026-12-04).
  const candidat = account?.role === 'utilisateur'
  const profil = useProfilPro(account?.id)
  const envoyees = new Set(useCandidaturesCompte(account?.id).map((c) => c.offreId))
  const [aPostuler, setAPostuler] = useState<OffreResumee | null>(null)

  const passe = (o: OffreResumee, sauf?: FiltreOffre) =>
    passeFiltres((f) => valeursOffre(o, f), selection, FILTRES_OFFRES, sauf) && (!salaire || !!(o.salaireMin || o.salaireMax)) && (!q || texteOffre(o).includes(q))
  const duContrat = offres.filter((o) => !contrat || o.contrat === contrat)
  const liste = trierOffres(
    duContrat.filter((o) => passe(o)),
    tri,
  )
  const { page, pages, elements } = pageDe(liste, Number(params.get('page') ?? 1), PAR_PAGE_OFFRES)
  const resultats = t('liste.offres', { count: liste.length })

  const modifier = (maj: (p: URLSearchParams) => void) =>
    setParams((p) => {
      maj(p)
      p.delete('page')
      return p
    })
  const cocher = (f: FiltreOffre, valeurs: string[]) =>
    modifier((p) => {
      p.delete(f)
      valeurs.forEach((v) => p.append(f, v))
    })
  const toutEffacer = () => modifier((p) => [...FILTRES_OFFRES, 'salaire', 'q'].forEach((k) => p.delete(k)))
  const aFiltres = FILTRES_OFFRES.some((f) => selection[f].length > 0) || salaire || !!q

  const libelle = (f: FiltreOffre, v: string) => (f === 'niveau' ? tc(`emploi.niveaux.${v as (typeof NIVEAUX_ETUDES)[number]}`) : f === 'experience' ? tc(`emploi.experiences.${v as (typeof EXPERIENCES)[number]}`) : f === 'mode' ? tc(`emploi.modes.${v as (typeof MODES_TRAVAIL)[number]}`) : v)
  const options = (f: FiltreOffre) => {
    const ordre = ORDRES[f]
    return optionsDuFiltre(duContrat, f, valeursOffre, (o) => passe(o, f))
      .map((o) => ({ ...o, libelle: libelle(f, o.valeur) }))
      .sort((a, b) => (ordre ? ordre.indexOf(a.valeur) - ordre.indexOf(b.valeur) : b.nombre - a.nombre || a.libelle.localeCompare(b.libelle)))
  }
  // Les contrats proposés : ceux des offres en ligne, dans l'ordre de la liste.
  const contrats = CONTRATS.filter((c) => offres.some((o) => o.contrat === c))
  const versContrat = (c?: string) => {
    const p = new URLSearchParams(params)
    p.delete('page')
    if (c) p.set('contrat', c)
    else p.delete('contrat')
    const s = p.toString()
    return s ? `${ROUTES.emploi}?${s}` : ROUTES.emploi
  }

  return (
    <>
      <Ariane items={[{ label: t('liste.ariane'), to: ROUTES.emploi }, { label: t('liste.arianeOffres') }]} />
      <EnteteListe
        titre={t('liste.titre')}
        intro={t('liste.intro')}
        pilulesAria={t('liste.contratsAria')}
        pilules={[
          { cle: 'toutes', vers: versContrat(), libelle: t('liste.toutes', { n: offres.length }), actif: !contrat },
          ...contrats.map((c) => ({ cle: c, vers: versContrat(c), libelle: t('liste.contrat', { libelle: tc(`emploi.contrats.${c}`), n: offres.filter((o) => o.contrat === c).length }), actif: contrat === c })),
        ]}
        recherche={<RechercheListe key={qBrut} valeur={qBrut} placeholder={t('liste.recherche')} bouton={t('liste.rechercher')} onRecherche={(v) => modifier((p) => (v ? p.set('q', v) : p.delete('q')))} />}
        filtres={
          <RangeePilules>
            {FILTRES_OFFRES.map((f) => (
              <FiltreListe
                key={f}
                titre={t(`liste.filtres.${f}`)}
                options={options(f)}
                coches={selection[f]}
                onChange={(v) => cocher(f, v)}
                recherche={f === 'ville' || f === 'domaine' ? t(`liste.chercher.${f}`) : undefined}
                resultats={resultats}
              />
            ))}
            <FiltreBascule libelle={t('liste.salaireIndique')} actif={salaire} onChange={(on) => modifier((p) => (on ? p.set('salaire', '1') : p.delete('salaire')))} />
            {aFiltres && (
              <Button variant="link" className="flex-none px-1.5" onClick={toutEffacer}>
                {t('liste.toutEffacer')}
              </Button>
            )}
          </RangeePilules>
        }
      />
      {candidat ? (
        <GrilleFiche
          aside={
            <div className="hidden lg:contents">
              <EspaceEmploi />
            </div>
          }
        >
          <BarreResultats
            texte={resultats}
            tri={{
              valeur: tri,
              options: TRIS_OFFRES.map((v) => ({ valeur: v, libelle: t(`liste.tris.${v}`) })),
              onChange: (v) => modifier((p) => (v === 'recentes' ? p.delete('tri') : p.set('tri', v))),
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
              <div className="flex flex-col gap-2.5 px-3 sm:px-0">
                {elements.map((o) => (
                  <VignetteOffre key={o.id} offre={o} action={candidat && <ActionOffre offre={o} envoyee={envoyees.has(o.id)} onPostuler={() => setAPostuler(o)} />} />
                ))}
              </div>
              <PaginationListe
                page={page}
                pages={pages}
                total={liste.length}
                parPage={PAR_PAGE_OFFRES}
                unite={t('liste.unite', { count: liste.length })}
                onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))}
              />
            </>
          )}
        </GrilleFiche>
      ) : (
        <>
          <BarreResultats
            texte={resultats}
            tri={{
              valeur: tri,
              options: TRIS_OFFRES.map((v) => ({ valeur: v, libelle: t(`liste.tris.${v}`) })),
              onChange: (v) => modifier((p) => (v === 'recentes' ? p.delete('tri') : p.set('tri', v))),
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
              <div className="flex flex-col gap-2.5 px-3 sm:px-0">
                {elements.map((o) => (
                  <VignetteOffre key={o.id} offre={o} action={candidat && <ActionOffre offre={o} envoyee={envoyees.has(o.id)} onPostuler={() => setAPostuler(o)} />} />
                ))}
              </div>
              <PaginationListe
                page={page}
                pages={pages}
                total={liste.length}
                parPage={PAR_PAGE_OFFRES}
                unite={t('liste.unite', { count: liste.length })}
                onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))}
              />
            </>
          )}
        </>
      )}
      {aPostuler && <FenetrePostuler offre={aPostuler} profil={profil} ouverte onFermer={() => setAPostuler(null)} />}
    </>
  )
}

/** L'action d'une offre dans la liste, pour une personne : « Postuler maintenant », ou « Candidature envoyée ✓ » (vers Mes candidatures). */
function ActionOffre({ offre: o, envoyee, onPostuler }: { offre: OffreResumee; envoyee: boolean; onPostuler: () => void }) {
  const { t } = useTranslation('candidat')
  return envoyee ? (
    <Button asChild variant="outline" size="md">
      <Lien to={ROUTES.candidatures}>{t('offre.envoyee.bouton')}</Lien>
    </Button>
  ) : (
    <Button size="md" onClick={onPostuler}>
      {t('offre.postuler')}
      <span className="sr-only"> : {o.titre}</span>
      <ArrowRight aria-hidden />
    </Button>
  )
}
