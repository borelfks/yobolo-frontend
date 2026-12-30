import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { endOfMonth, parseISO, startOfMonth, subMonths } from 'date-fns'
import { BriefcaseBusiness, CalendarClock, ClipboardList, ListChecks, MailCheck, Search, SlidersHorizontal } from 'lucide-react'
import { useCollection } from '@/data'
import { useCandidaturesCompte, useOffresResumees, useProfilPro } from '@/data/hooks'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CourbeMois, GraphiqueCandidatures } from '@/modules/compte/mon-espace/components/GraphiquesTableau'
import { debutDePeriode, entretienAVenir, groupeStatut, PERIODES_CANDIDATURES, prochaineAction } from '@/modules/emploi/candidat/candidatCandidatures'
import { CarteBrouillon, CarteCandidatureSuivie, ColonneCandidatures, EnTeteCandidatures, PliableMobile } from '@/modules/emploi/candidat/components/candidatures/BlocsCandidatures'
import { PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { TuileChiffre } from '@/shared/blocs/Cartes'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'
import { SkeletonList, SkeletonZone } from '@/shared/blocs/Squelettes'
import { PucesCompte } from '@/shared/blocs/CadreCompte'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import type { TypeContrat } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate, jourISO } from '@/shared/utils/dates'
import { CONTRATS } from '@/shared/utils/emploi'
import { entretienDe, FILTRES_ETAT, filtreDeLEtat, type FiltreEtat } from '@/shared/utils/entretiens'
import { num } from '@/shared/utils/format'
import { simplifier } from '@/shared/utils/recherche'
import { ROUTES } from '@/shared/utils/routes'

type Filtre = 'toutes' | FiltreEtat
const FILTRES: Filtre[] = ['toutes', ...FILTRES_ETAT, 'retiree']
const TOUS = 'tous'
const PAR_PAGE = 10

/**
 * « Mes candidatures » (image du client, 2026-12-30) : la carte du candidat ;
 * quatre chiffres (candidatures actives, entretiens, réponses reçues,
 * prochaines actions) ; les candidatures par statut et leur évolution sur six
 * mois ; les types d'offre (Toutes, Emploi, Stage, Apprentissage), la
 * recherche et les filtres (ville, pays, date, statut, entreprise) ; chaque
 * candidature en carte, ses étapes en ligne, sa dernière mise à jour et sa
 * prochaine action ; à droite, les conseils, la préparation, les notifications
 * et le bureau privé. Tout est calculé ; filtres et page dans l'adresse.
 */
export function MesCandidatures() {
  return (
    <CadreMonCompte page="candidatures">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonList rows={3} />
          </SkeletonZone>
        }
      >
        <Candidatures />
      </ChargementDonnees>
    </CadreMonCompte>
  )
}

function Candidatures() {
  const { t } = useTranslation('candidat')
  const { account } = useSession()
  const [parametres, setParametres] = useParametresRecherche()
  const [maintenant] = useState(() => new Date())
  const [aujourdhui] = useState(() => jourISO(new Date()))
  const [filtresOuverts, setFiltresOuverts] = useState(false)
  const candidatures = useCandidaturesCompte(account?.id)
  const offres = useOffresResumees({ fermees: true })
  const entretiens = useCollection('entretiens')
  const profil = useProfilPro(account?.id)
  const etatDe = useEtatCandidature()
  const offreDe = (id: string) => offres.find((o) => o.id === id)
  // Les candidatures commencées et pas encore envoyées (« Enregistrer et terminer plus tard »).
  const brouillons = useCollection('brouillonsCandidature').filter((b) => b.compteId === account?.id && !candidatures.some((c) => c.offreId === b.offreId && c.statut !== 'retiree'))

  // Les filtres, dans l'adresse.
  const lire = (cle: string) => parametres.get(cle) ?? ''
  const type = CONTRATS.find((c) => c === lire('type'))
  const statut: Filtre = FILTRES.find((f) => f === lire('statut')) ?? 'toutes'
  const periode = PERIODES_CANDIDATURES.find((p) => p === lire('periode'))
  const q = lire('q')
  const changer = (cle: string, valeur?: string) =>
    setParametres(
      (p) => {
        if (valeur && valeur !== TOUS) p.set(cle, valeur)
        else p.delete(cle)
        p.delete('page')
        return p
      },
      { replace: true },
    )

  if (!account) return null
  // Les chiffres et les graphiques : toutes ses candidatures, sans filtre.
  const envoyees = candidatures.filter((c) => c.statut !== 'retiree')
  const actives = envoyees.filter((c) => c.statut !== 'recrutee' && c.statut !== 'refusee')
  const mesEntretiens = entretiens.filter((e) => candidatures.some((c) => c.id === e.candidatureId) && entretienAVenir(e, maintenant))
  const reponses = envoyees.filter((c) => c.statut === 'recrutee' || c.statut === 'refusee')
  const prochaines = actives.filter((c) => prochaineAction(c, etatDe(c)).aLui).length + brouillons.length
  const parGroupe = (['examen', 'entretien', 'reponse'] as const).map((g) => ({ etat: t(`candidatures.groupes.${g}`), nombre: envoyees.filter((c) => groupeStatut(etatDe(c)) === g).length }))
  const courbe = Array.from({ length: 6 }, (_, k) => startOfMonth(subMonths(maintenant, 5 - k))).map((m) => ({
    mois: formaterDate(m, 'moisCourt'),
    nombre: candidatures.filter((c) => parseISO(c.le) >= m && parseISO(c.le) <= endOfMonth(m)).length,
  }))

  // Les filtres : type d'offre, recherche, ville, pays, date, statut, entreprise.
  const avecOffre = candidatures.flatMap((c) => {
    const o = offreDe(c.offreId)
    return o ? [{ c, o }] : []
  })
  const brouillonsOffres = brouillons.flatMap((b) => {
    const o = offreDe(b.offreId)
    return o ? [{ b, o }] : []
  })
  const toutesLesOffres = [...avecOffre.map((x) => x.o), ...brouillonsOffres.map((x) => x.o)]
  const villes = [...new Set(toutesLesOffres.map((o) => o.ville).filter(Boolean))].sort()
  const pays = [...new Set(toutesLesOffres.map((o) => o.pays).filter((p): p is string => !!p))].sort()
  const entreprises = [...new Map(toutesLesOffres.map((o) => [o.entreprise.id, o.entreprise.nom])).entries()].sort((a, b) => a[1].localeCompare(b[1]))
  const debut = periode ? debutDePeriode(periode, maintenant) : undefined
  const garde = (o: (typeof toutesLesOffres)[number], le: string, sauf?: 'type') =>
    (sauf === 'type' || !type || o.contrat === type) &&
    (!q || simplifier(`${o.titre} ${o.entreprise.nom}`).includes(simplifier(q))) &&
    (!lire('ville') || o.ville === lire('ville')) &&
    (!lire('pays') || o.pays === lire('pays')) &&
    (!lire('entreprise') || o.entreprise.id === lire('entreprise')) &&
    (!debut || parseISO(le) >= debut)
  const dansStatut = (c: (typeof candidatures)[number]) => statut === 'toutes' || filtreDeLEtat(etatDe(c)) === statut
  const lignes = [
    // Les brouillons d'abord, sous « Toutes » seulement.
    ...(statut === 'toutes' ? brouillonsOffres.filter(({ b, o }) => garde(o, b.le)).map((x) => ({ cle: x.b.id, brouillon: x })) : []),
    ...avecOffre.filter(({ c, o }) => garde(o, c.le) && dansStatut(c)).map((x) => ({ cle: x.c.id, candidature: x })),
  ]
  const nombreType = (tp?: TypeContrat) => avecOffre.filter(({ c, o }) => garde(o, c.le, 'type') && (!tp || o.contrat === tp) && dansStatut(c)).length + (statut === 'toutes' ? brouillonsOffres.filter(({ b, o }) => garde(o, b.le, 'type') && (!tp || o.contrat === tp)).length : 0)
  const pages = Math.max(1, Math.ceil(lignes.length / PAR_PAGE))
  const page = Math.min(pages, Math.max(1, Number(lire('page')) || 1))
  const visibles = lignes.slice((page - 1) * PAR_PAGE, page * PAR_PAGE)
  const filtre = !!(type || q || lire('ville') || lire('pays') || lire('entreprise') || periode || statut !== 'toutes')
  const derniere = actives.map((c) => offreDe(c.offreId)).find(Boolean)

  const tuiles = [
    { cle: 'actives', valeur: actives.length, icone: ClipboardList },
    { cle: 'entretiens', valeur: mesEntretiens.length, icone: CalendarClock },
    { cle: 'reponses', valeur: reponses.length, icone: MailCheck },
    { cle: 'actions', valeur: prochaines, icone: ListChecks },
  ] as const

  const filtres = (
    <div className={cn('flex flex-wrap gap-2 *:min-w-0 max-md:*:w-full', !filtresOuverts && 'max-md:hidden')}>
      <FiltreDeroulant label={t('candidatures.filtresListe.ville')} valeur={lire('ville') || TOUS} tous={{ valeur: TOUS, libelle: t('candidatures.filtresListe.ville') }} options={villes.map((v) => ({ valeur: v, libelle: v }))} surChoix={(v) => changer('ville', v)} />
      <FiltreDeroulant label={t('candidatures.filtresListe.pays')} valeur={lire('pays') || TOUS} tous={{ valeur: TOUS, libelle: t('candidatures.filtresListe.pays') }} options={pays.map((p) => ({ valeur: p, libelle: p }))} surChoix={(v) => changer('pays', v)} />
      <FiltreDeroulant label={t('candidatures.filtresListe.date')} valeur={periode ?? TOUS} tous={{ valeur: TOUS, libelle: t('candidatures.filtresListe.date') }} options={PERIODES_CANDIDATURES.map((p) => ({ valeur: p, libelle: t(`candidatures.periodes.${p}`) }))} surChoix={(v) => changer('periode', v)} />
      <FiltreDeroulant
        label={t('candidatures.filtresListe.statut')}
        valeur={statut === 'toutes' ? TOUS : statut}
        tous={{ valeur: TOUS, libelle: t('candidatures.filtresListe.statut') }}
        options={FILTRES.filter((f): f is Exclude<Filtre, 'toutes'> => f !== 'toutes').map((f) => ({ valeur: f, libelle: t(`candidatures.statuts.${f}`) }))}
        surChoix={(v) => changer('statut', v)}
      />
      <FiltreDeroulant label={t('candidatures.filtresListe.entreprise')} valeur={lire('entreprise') || TOUS} tous={{ valeur: TOUS, libelle: t('candidatures.filtresListe.entreprise') }} options={entreprises.map(([id, nom]) => ({ valeur: id, libelle: nom }))} surChoix={(v) => changer('entreprise', v)} />
    </div>
  )

  return (
    <div className="flex flex-col gap-2 lg:gap-3">
      <EnTeteCandidatures compte={account} profil={profil} />
      <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3 max-sm:px-3">
        {tuiles.map((x) => (
          <li key={x.cle}>
            <TuileChiffre nom={t(`candidatures.tuiles.${x.cle}`)} valeur={num(x.valeur)} icone={x.icone} className="h-full" />
          </li>
        ))}
      </ul>
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-3">
        <div className="flex min-w-0 flex-col gap-2 lg:gap-3">
          <div className="grid gap-px sm:gap-2 md:grid-cols-2 lg:gap-3">
            <PliableMobile titre={t('candidatures.parStatut', { n: envoyees.length })}>
              <GraphiqueCandidatures titre={t('candidatures.parStatut', { n: envoyees.length })} donnees={parGroupe} />
            </PliableMobile>
            <PliableMobile titre={t('candidatures.evolution')}>
              <CourbeMois titre={t('candidatures.evolution')} serie={t('candidatures.serie')} donnees={courbe} />
            </PliableMobile>
          </div>
          <section aria-labelledby="mes-candidatures-liste" className="flex flex-col gap-2 lg:gap-3">
            <h2 id="mes-candidatures-liste" className="sr-only">
              {t('candidatures.liste')}
            </h2>
            <div className="max-sm:px-3">
              <PucesCompte
                titre={t('candidatures.typesAria')}
                puces={[
                  { cle: 'toutes', vers: lienType(parametres), libelle: t('candidatures.types.toutes', { n: nombreType() }), actif: !type },
                  ...CONTRATS.map((c) => ({ cle: c, vers: lienType(parametres, c), libelle: t(`candidatures.types.${c}`), actif: type === c })),
                ]}
              />
            </div>
            <div className="flex flex-col gap-2 max-sm:px-3">
              <div className="flex gap-2">
                <label className="relative min-w-0 flex-1">
                  <span className="sr-only">{t('candidatures.recherche')}</span>
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input type="search" defaultValue={q} placeholder={t('candidatures.recherche')} className="bg-card pl-9" onChange={(e) => changer('q', e.target.value.trim())} />
                </label>
                <Button type="button" variant="outline" size="icon" className="shrink-0 bg-card md:hidden" aria-expanded={filtresOuverts} aria-label={t('candidatures.filtresBouton')} onClick={() => setFiltresOuverts(!filtresOuverts)}>
                  <SlidersHorizontal aria-hidden />
                </Button>
              </div>
              {filtres}
            </div>
            {visibles.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {visibles.map((l) => (
                  <li key={l.cle}>
                    {'brouillon' in l && l.brouillon ? (
                      <CarteBrouillon b={l.brouillon.b} o={l.brouillon.o} aujourdhui={aujourdhui} />
                    ) : 'candidature' in l && l.candidature ? (
                      <CarteCandidatureSuivie c={l.candidature.c} o={l.candidature.o} etat={etatDe(l.candidature.c)} entretien={entretienDe(entretiens, l.candidature.c.id)} />
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icone={BriefcaseBusiness}
                titre={filtre ? t('candidatures.videFiltre.titre') : t('candidatures.vide.titre')}
                texte={filtre ? t('candidatures.videFiltre.texte') : t('candidatures.vide.texte')}
                action={
                  filtre ? (
                    <Button asChild variant="outline">
                      <Lien to={ROUTES.candidatures}>{t('candidatures.videFiltre.action')}</Lien>
                    </Button>
                  ) : (
                    <Button asChild>
                      <Lien to={ROUTES.emploi}>{t('candidatures.vide.action')}</Lien>
                    </Button>
                  )
                }
              />
            )}
            {lignes.length > PAR_PAGE && <PaginationListe page={page} pages={pages} total={lignes.length} parPage={PAR_PAGE} unite={t('candidatures.unite')} onPage={(p) => changer('page', String(p))} />}
          </section>
        </div>
        <ColonneCandidatures profil={profil} derniere={derniere} />
      </div>
    </div>
  )
}

/** L'adresse d'un type d'offre, les autres filtres gardés (la page repart de 1). */
function lienType(parametres: URLSearchParams, type?: string) {
  const p = new URLSearchParams(parametres)
  if (type) p.set('type', type)
  else p.delete('type')
  p.delete('page')
  const texte = p.toString()
  return `${ROUTES.candidatures}${texte ? `?${texte}` : ''}`
}
