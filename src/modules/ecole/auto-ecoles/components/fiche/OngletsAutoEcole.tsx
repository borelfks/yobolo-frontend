import { createElement, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMedias, usePermisCatalogue, useSessions } from '@/data/hooks'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/shadcn/table'
import { Lien } from '@/shared/ui/Lien'
import type { AutoEcole, PermisCode } from '@/shared/types'
import { fcfa } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'
import { Carte, RangeePuces, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { PourquoiNousChoisir } from '@/modules/ecole/auto-ecoles/components/fiche/AsideAutoEcole'
import { ICONES_PERMIS } from '@/modules/ecole/auto-ecoles/autoEcolePermis'
import { BadgeCheck, CalendarDays, CarFront, Check, ChevronRight, Clock, Coins, Funnel, GraduationCap, Hourglass, Info, ListChecks, MapPin, RotateCcw, type LucideIcon } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { CaseFiltre } from '@/modules/ecole/etablissements/components/liste/Vues'
import { parDate, permisDe, prixDe, sessionDays, sessionDuration, sessionHours } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'
import { GalerieEtablissement, LigneInfo } from '@/modules/ecole/etablissements/components/fiche/OngletsEtablissement'
import { demoDate, lireDateFrancaise } from '@/shared/utils/dates'
import { differenceInCalendarDays, startOfDay } from 'date-fns'

/** Les sessions du planning : celles des 30 prochains jours, puis les autres. */
const PERIODES_SESSION = ['prochaines', 'aVenir'] as const
type PeriodeSession = (typeof PERIODES_SESSION)[number]
const JOURS_PROCHAINES = 30

/** Une puce « Catégorie de permis » : toutes, ou un permis. */
type ChoixPermis = 'tous' | PermisCode

/** Les puces « Catégorie de permis » : Toutes, Permis A, Permis B… */
function PucesPermis({ codes, valeur, onChange }: { codes: PermisCode[]; valeur: ChoixPermis; onChange: (v: ChoixPermis) => void }) {
  const { t } = useTranslation('driving-schools')
  return (
    <RangeePuces<ChoixPermis>
      libelle={t('profile.filters.category')}
      valeur={valeur}
      onChange={onChange}
      options={[{ valeur: 'tous', libelle: t('profile.fiche.toutes') }, ...codes.map((c) => ({ valeur: c, libelle: t('common.licence', { code: c }) }))]}
    />
  )
}

/** Une rubrique du panneau de filtres : son titre et ses choix à cocher (avec leur nombre et, s'il y en a, leur icône). */
type RubriqueFiltre = { titre: string; choix: { valeur: string; libelle: string; nombre: number; icone?: LucideIcon }[]; coches: string[]; onChange: (coches: string[]) => void }

/**
 * Le panneau de filtres d'un onglet de la fiche d'une auto-école (« Filtrer le
 * planning », « Filtrer les formations », maquette pages 36 et 38) : ses
 * rubriques à cocher, plusieurs choix possibles, puis « Réinitialiser ». Sur
 * ordinateur seulement (sur téléphone, les puces de l'onglet).
 */
function PanneauFiltres({ titre, rubriques, onReinitialiser }: { titre: string; rubriques: RubriqueFiltre[]; onReinitialiser: () => void }) {
  const { t } = useTranslation('driving-schools')
  return (
    <aside aria-label={titre} className="hidden flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:flex">
      <h2 className="flex items-center gap-2 border-b border-border px-1.5 pb-3 text-ui font-extrabold text-foreground">
        <Funnel className="size-5 text-primary" aria-hidden />
        {titre}
      </h2>
      {rubriques.map((r, i) => (
        <section key={r.titre} className={cn('flex flex-col gap-1', i > 0 && 'border-t border-border pt-3')}>
          <h3 className="px-1.5 pb-1 text-sm font-extrabold text-foreground">{r.titre}</h3>
          <ul className="flex flex-col gap-0.5">
            {r.choix.map((c) => (
              <li key={c.valeur}>
                <CaseFiltre coche={r.coches.includes(c.valeur)} libelle={c.libelle} nombre={c.nombre} icone={c.icone} pastille="text-muted-foreground" onChange={(oui) => r.onChange(oui ? [...r.coches, c.valeur] : r.coches.filter((v) => v !== c.valeur))} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Button variant="secondary" className="w-full" onClick={onReinitialiser}>
        <RotateCcw aria-hidden />
        {t('profile.schedule.reinitialiser')}
      </Button>
    </aside>
  )
}

/* --- 1. Aperçu -------------------------------------------------------------- */

/**
 * Onglet « Aperçu » (maquette, page 35) : à gauche la présentation (du texte
 * seul, sans image, comme la maquette) et les informations clés ; au milieu les
 * permis proposés en tuiles (icône, permis, nom ; vers la page du permis) et
 * « Pourquoi nous choisir ? » sur deux colonnes ; dessous la galerie en
 * albums. « Contact & accès » est dans la colonne de droite.
 */
export function ApercuAutoEcole({ a }: { a: AutoEcole }) {
  const { t } = useTranslation('driving-schools')
  const codes = permisDe(a)
  const nbMedias = useMedias(a.id).length
  return (
    <div className="flex min-w-0 flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:gap-4">
      <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
        <Carte className="min-w-0 gap-3">
          <TitreCarte className="flex items-center gap-2">
            <Info className="size-5 shrink-0 text-primary" aria-hidden />
            {t('profile.overview.presentationTitle')}
          </TitreCarte>
          <p className="text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line text-foreground-soft">{a.description}</p>
        </Carte>
        <Carte className="min-w-0 gap-0">
          <TitreCarte className="flex items-center gap-2 pb-2">
            <ListChecks className="size-5 shrink-0 text-primary" aria-hidden />
            {t('profile.overview.keyInfo')}
          </TitreCarte>
          <dl>
            {a.creation > 0 && <LigneInfo icone={CalendarDays} cle={t('profile.overview.facts.founded')} valeur={String(a.creation)} />}
            <LigneInfo icone={MapPin} cle={t('profile.overview.facts.location')} valeur={`${a.ville} – ${a.quartier}`} />
            {a.horaires && <LigneInfo icone={Clock} cle={t('profile.overview.facts.hours')} valeur={a.horaires} />}
            {a.agreee && (
              <LigneInfo
                icone={BadgeCheck}
                cle={t('profile.overview.facts.status')}
                valeur={
                  <Badge variant="solid-green">
                    <Check aria-hidden />
                    {t('common.approved')}
                  </Badge>
                }
              />
            )}
          </dl>
        </Carte>
      </div>
      <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
        <Carte className="@container min-w-0 gap-3">
          <TitreCarte className="flex items-center gap-2">
            <CarFront className="size-5 shrink-0 text-primary" aria-hidden />
            {t('profile.overview.licences')}
          </TitreCarte>
          <ul className="grid grid-cols-2 gap-2 @[24rem]:grid-cols-4">
            {codes.map((c) => (
              <li key={c} className="min-w-0">
                <Lien to={ROUTES.license(a.id, c)} aria-label={t('profile.fiche.permisAria', { code: c })} className="flex h-full flex-col items-center gap-1.5 rounded-lg bg-muted px-1 py-3.5 text-center no-underline transition-colors hover:bg-primary-wash motion-reduce:transition-none">
                  {createElement(ICONES_PERMIS[c], { className: 'size-7 text-primary', 'aria-hidden': true })}
                  <b className="text-sm text-foreground">{t('common.licence', { code: c })}</b>
                  <span className="w-full text-meta leading-tight break-words hyphens-auto text-muted-foreground">{t(`permis.${c}.name`)}</span>
                </Lien>
              </li>
            ))}
          </ul>
        </Carte>
        <PourquoiNousChoisir atouts={a.atouts} large />
      </div>
      {/* La galerie en albums, comme l'onglet Galerie : les trois premiers, sur une ligne. */}
      {nbMedias > 0 && (
        <div className="min-w-0 lg:col-span-2">
          <GalerieEtablissement
            e={a}
            pour="auto-ecole"
            titre={t('profile.overview.gallery', { count: nbMedias })}
            intro={null}
            max={3}
            lien={
              <Lien to={ROUTES.drivingSchool(a.id, 'galerie')} className="text-sm font-bold text-primary no-underline hover:underline">
                {t('profile.overview.seeGallery')}
              </Lien>
            }
          />
        </div>
      )}
    </div>
  )
}

/* --- 2. Formations & Permis ------------------------------------------------- */

/**
 * Onglet « Formations & Permis » (maquette, page 36), sur toute la largeur : à
 * gauche « Filtrer les formations » (catégorie de permis à cocher ; plus de
 * « Type de formation », retiré le 2026-12-22) ; au milieu une ligne par permis (photo, nom, ce qu'il
 * permet de conduire, durée et prix avec leur icône, « Voir les détails ») ;
 * à droite « Pourquoi nous choisir ? ». Sur téléphone, les puces « Catégorie
 * de permis ».
 */
export function FormationsAutoEcole({ a }: { a: AutoEcole }) {
  const { t } = useTranslation('driving-schools')
  const catalogue = usePermisCatalogue()
  const codes = permisDe(a)
  const [coches, setCoches] = useState<PermisCode[]>([])
  const liste = codes.filter((c) => coches.length === 0 || coches.includes(c))
  return (
    <div className="flex min-w-0 flex-col gap-2 lg:grid lg:grid-cols-[220px_minmax(0,1fr)_240px] lg:items-start lg:gap-4">
      <PanneauFiltres
        titre={t('profile.trainings.filtrer')}
        onReinitialiser={() => setCoches([])}
        rubriques={[{ titre: t('profile.filters.category'), choix: codes.map((c) => ({ valeur: c, libelle: t('common.licenceTitle', { code: c, name: t(`permis.${c}.filtre`) }), nombre: 1, icone: ICONES_PERMIS[c] })), coches, onChange: (v) => setCoches(v as PermisCode[]) }]}
      />
      <Carte className="min-w-0 gap-3">
        <div className="flex items-center justify-between gap-2">
          <TitreCarte className="flex items-center gap-2">
            <GraduationCap className="size-5 shrink-0 text-primary" aria-hidden />
            {t('profile.trainings.title')}
          </TitreCarte>
          <span className="shrink-0 text-meta text-muted-foreground">{t('profile.trainings.count', { count: liste.length })}</span>
        </div>
        <div className="lg:hidden">
          <PucesPermis codes={codes} valeur={coches.length === 1 ? coches[0]! : 'tous'} onChange={(v) => setCoches(v === 'tous' ? [] : [v])} />
        </div>
        {liste.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{t('profile.filters.aucuneFormation')}</p>}
        {liste.map((c) => (
          <article key={c} className="flex flex-col gap-3 rounded-md border border-border p-3 sm:flex-row sm:items-center sm:gap-4">
            <img src={catalogue[c].image} alt="" className="h-[120px] w-full rounded-md bg-muted object-cover sm:h-[82px] sm:w-[140px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h4 className="text-base font-bold text-foreground">{t('common.licenceTitle', { code: c, name: t(`permis.${c}.filtre`) })}</h4>
              <p className="text-sm text-muted-foreground">{t(`permis.${c}.sub`)}</p>
              <p className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="size-4 shrink-0 text-primary" aria-hidden />
                  {t(`permis.${c}.duration`)}
                </span>
                <span className="flex items-center gap-1.5 font-bold text-primary">
                  <Coins className="size-4 shrink-0" aria-hidden />
                  {prixDe(a, c) ? fcfa(prixDe(a, c)!) : t('profile.prices.surDemande')}
                </span>
              </p>
            </div>
            <Button asChild variant="outline" size="md" className="shrink-0">
              <Lien to={ROUTES.license(a.id, c)}>
                {t('profile.trainings.details')}
                <ChevronRight aria-hidden />
              </Lien>
            </Button>
          </article>
        ))}
      </Carte>
      <PourquoiNousChoisir atouts={a.atouts} />
    </div>
  )
}

/* --- 3. Planning ------------------------------------------------------------ */

/**
 * Onglet « Planning » (maquette, page 38) : à gauche « Filtrer le planning »
 * (les permis à cocher, plusieurs possibles, chacun avec son icône ;
 * « Réinitialiser ») ; à droite les prochaines sessions : le permis avec sa
 * photo, la date de début, les horaires, la durée et les places, chacun avec
 * son icône. Sur téléphone, les puces « Catégorie de permis » et une carte par
 * session ; à droite « Prochaine rentrée » (`ProchaineRentree`). Sur toute la
 * largeur de la fiche, sans la colonne de contact.
 */
export function PlanningAutoEcole({ a }: { a: AutoEcole }) {
  const { t } = useTranslation('driving-schools')
  const catalogue = usePermisCatalogue()
  const codes = permisDe(a)
  const sessions = parDate(useSessions(a.id).filter((s) => a.permis.includes(s.permis)))
  const [coches, setCoches] = useState<PermisCode[]>([])
  const [periodes, setPeriodes] = useState<PeriodeSession[]>([])
  // « Prochaines sessions » : celles qui commencent dans les 30 jours ; « Sessions à venir » : plus tard.
  const [aujourdhui] = useState(() => startOfDay(new Date()))
  const periodeDe = (debut: string): PeriodeSession => (differenceInCalendarDays(lireDateFrancaise(debut) ?? aujourdhui, aujourdhui) <= JOURS_PROCHAINES ? 'prochaines' : 'aVenir')
  const passePermis = (s: (typeof sessions)[number]) => coches.length === 0 || coches.includes(s.permis)
  const passePeriode = (s: (typeof sessions)[number]) => periodes.length === 0 || periodes.includes(periodeDe(s.debut))
  const liste = sessions.filter((s) => passePermis(s) && passePeriode(s))
  // Le nombre de sessions de chaque choix, avec l'autre filtre appliqué.
  const nombre = (c: PermisCode) => sessions.filter((s) => s.permis === c && passePeriode(s)).length
  const nombrePeriode = (p: PeriodeSession) => sessions.filter((s) => periodeDe(s.debut) === p && passePermis(s)).length
  const reinitialiser = () => {
    setCoches([])
    setPeriodes([])
  }
  const horaires = (h: string[]) => [sessionDays(t, h[0] ?? ''), sessionHours(t, h[1] ?? '')]
  const photo = (c: PermisCode) => catalogue[c]?.image
  return (
    <div className="flex min-w-0 flex-col gap-2 lg:grid lg:grid-cols-[220px_minmax(0,1fr)_210px] lg:items-start lg:gap-4">
      <PanneauFiltres
        titre={t('profile.schedule.filtrer')}
        onReinitialiser={reinitialiser}
        rubriques={[
          { titre: t('profile.filters.category'), choix: codes.map((c) => ({ valeur: c, libelle: t('common.licenceTitle', { code: c, name: t(`permis.${c}.filtre`) }), nombre: nombre(c), icone: ICONES_PERMIS[c] })), coches, onChange: (v) => setCoches(v as PermisCode[]) },
          { titre: t('profile.schedule.session'), choix: PERIODES_SESSION.map((p) => ({ valeur: p, libelle: t(`profile.schedule.periodes.${p}`), nombre: nombrePeriode(p) })), coches: periodes, onChange: (v) => setPeriodes(v as PeriodeSession[]) },
        ]}
      />
      <Carte className="min-w-0 gap-3">
        <TitreCarte className="flex items-center gap-2">
          <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden />
          {t('profile.schedule.title')}
        </TitreCarte>
        <div className="lg:hidden">
          <PucesPermis codes={codes} valeur={coches.length === 1 ? coches[0]! : 'tous'} onChange={(v) => setCoches(v === 'tous' ? [] : [v])} />
        </div>
        {liste.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">{t('profile.filters.aucuneSession')}</p>
        ) : (
          <>
            <Table className="max-sm:hidden [&_td]:px-2 [&_th]:px-2">
              <TableHeader>
                <TableRow>
                  <TableHead>{t('profile.schedule.columns.training')}</TableHead>
                  <TableHead>{t('profile.schedule.columns.start')}</TableHead>
                  <TableHead>{t('profile.schedule.columns.hours')}</TableHead>
                  <TableHead>{t('profile.schedule.columns.duration')}</TableHead>
                  <TableHead>{t('profile.schedule.columns.places')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {liste.map((s) => {
                  const [jours, heures] = horaires(s.horaires)
                  return (
                    <TableRow key={s.id}>
                      <TableCell>
                        <span className="flex items-center gap-3">
                          {photo(s.permis) && <img src={photo(s.permis)} alt="" className="h-10 w-14 shrink-0 rounded-md bg-muted object-cover" />}
                          <span className="flex min-w-0 flex-col leading-tight">
                            <b className="text-foreground">{t('common.licence', { code: s.permis })}</b>
                            <span className="text-meta text-muted-foreground">{t(`permis.${s.permis}.name`)}</span>
                          </span>
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden />
                          {demoDate(s.debut)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <Clock className="size-4 shrink-0 text-primary" aria-hidden />
                          <span className="flex flex-col leading-tight whitespace-nowrap">
                            <span>{jours}</span>
                            <span>{heures}</span>
                          </span>
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <Hourglass className="size-4 shrink-0 text-primary" aria-hidden />
                          {sessionDuration(t, s.duree)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="green">{t('common.places', { count: s.places })}</Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <ul className="flex flex-col sm:hidden">
              {liste.map((s) => {
                const [jours, heures] = horaires(s.horaires)
                return (
                  <li key={s.id} className="flex items-center gap-3 border-t border-border py-3 text-sm">
                    {photo(s.permis) && <img src={photo(s.permis)} alt="" className="h-14 w-20 shrink-0 rounded-md bg-muted object-cover" />}
                    <span className="flex min-w-0 flex-col gap-1">
                      <b className="text-foreground">{t('common.licenceTitle', { code: s.permis, name: t(`permis.${s.permis}.name`) })}</b>
                      <span className="text-muted-foreground">{t('profile.schedule.debut', { date: demoDate(s.debut), duree: sessionDuration(t, s.duree) })}</span>
                      <span className="text-muted-foreground">{`${jours} · ${heures}`}</span>
                      <Badge variant="green" className="self-start">
                        {t('common.places', { count: s.places })}
                      </Badge>
                    </span>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Carte>
      <ProchaineRentree a={a} />
    </div>
  )
}

/** « Prochaine rentrée » (maquette, page 38) : la date de la prochaine session en grand, son permis et ses horaires ; rien s'il n'y en a pas. */
function ProchaineRentree({ a }: { a: AutoEcole }) {
  const { t } = useTranslation('driving-schools')
  const prochaine = parDate(useSessions(a.id).filter((s) => a.permis.includes(s.permis)))[0]
  if (!prochaine) return null
  const Icone = ICONES_PERMIS[prochaine.permis]
  return (
    <Carte className="min-w-0 gap-3 p-4">
      <TitreCarte className="flex items-center gap-2 text-base">
        <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden />
        {t('profile.schedule.nextIntake')}
      </TitreCarte>
      <p className="rounded-md bg-success-wash px-3 py-3 text-center text-titre-sm font-extrabold text-foreground">{demoDate(prochaine.debut)}</p>
      <p className="flex items-center gap-2.5 text-sm text-foreground-soft">
        <Icone className="size-[18px] shrink-0 text-primary" aria-hidden />
        {t('common.licenceTitle', { code: prochaine.permis, name: t(`permis.${prochaine.permis}.name`) })}
      </p>
      <p className="flex items-center gap-2.5 text-sm text-foreground-soft">
        <Clock className="size-[18px] shrink-0 text-primary" aria-hidden />
        {`${sessionDays(t, prochaine.horaires[0] ?? '')} : ${sessionHours(t, prochaine.horaires[1] ?? '')}`}
      </p>
    </Carte>
  )
}
