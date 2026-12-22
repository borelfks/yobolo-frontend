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
import { BadgeCheck, CalendarDays, CarFront, Check, Clock, Funnel, Hourglass, Info, ListChecks, MapPin, RotateCcw } from 'lucide-react'
import { CaseFiltre } from '@/modules/ecole/etablissements/components/liste/Vues'
import { parDate, permisDe, prixDe, sessionDays, sessionDuration, sessionHours, TYPES_FORMATION, type TypeFormation } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'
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

/** Onglet « Formations & Permis » : puces Catégorie et Type, puis une ligne par permis (photo, durée, prix, Voir les détails). */
export function FormationsAutoEcole({ a }: { a: AutoEcole }) {
  const { t } = useTranslation('driving-schools')
  const catalogue = usePermisCatalogue()
  const codes = permisDe(a)
  const [categorie, setCategorie] = useState<ChoixPermis>('tous')
  const [type, setType] = useState<TypeFormation>('tous')
  // Chaque permis est une formation initiale : « Renforcement / Recyclage » n'en montre aucun.
  const liste = codes.filter((c) => (categorie === 'tous' || c === categorie) && type !== 'refresher')
  return (
    <Carte>
      <TitreCarte>{t('profile.headers.trainings.title')}</TitreCarte>
      <p className="text-sm text-muted-foreground">{t('profile.headers.trainings.subtitle')}</p>
      <PucesPermis codes={codes} valeur={categorie} onChange={setCategorie} />
      <RangeePuces<TypeFormation>
        libelle={t('profile.trainings.type')}
        valeur={type}
        onChange={setType}
        options={TYPES_FORMATION.map((v) => ({ valeur: v, libelle: v === 'tous' ? t('profile.fiche.tous') : t(`profile.trainings.types.${v}`) }))}
      />
      <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
        <TitreCarte niveau={3}>{t('profile.trainings.title')}</TitreCarte>
        <span className="text-meta text-muted-foreground">{t('profile.trainings.count', { count: liste.length })}</span>
      </div>
      {liste.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{t('profile.filters.aucuneFormation')}</p>}
      {liste.map((c) => (
        <article key={c} className="flex flex-col gap-3 rounded-md border border-border p-3 sm:flex-row sm:items-center sm:gap-4">
          <img src={catalogue[c].image} alt="" className="h-[120px] w-full rounded-md object-cover sm:h-[82px] sm:w-[150px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h4 className="text-base font-bold text-foreground">{t('common.licenceTitle', { code: c, name: t(`permis.${c}.name`) })}</h4>
            <p className="text-sm text-muted-foreground">{t(`permis.${c}.sub`)}</p>
            <p className="flex flex-wrap gap-x-3.5 text-sm">
              <span className="text-muted-foreground">{t(`permis.${c}.duration`)}</span>
              <b className="text-primary">{prixDe(a, c) ? fcfa(prixDe(a, c)!) : t('profile.prices.surDemande')}</b>
            </p>
          </div>
          <Button asChild variant="secondary" size="md">
            <Lien to={ROUTES.license(a.id, c)}>{t('profile.trainings.details')}</Lien>
          </Button>
        </article>
      ))}
    </Carte>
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
      {/* Les filtres, comme « Affiner la recherche » de la liste des auto-écoles. */}
      <aside aria-label={t('profile.schedule.filtrer')} className="hidden flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:flex">
        <h2 className="flex items-center gap-2 border-b border-border px-1.5 pb-3 text-ui font-extrabold text-foreground">
          <Funnel className="size-5 text-primary" aria-hidden />
          {t('profile.schedule.filtrer')}
        </h2>
        <section className="flex flex-col gap-1">
          <h3 className="px-1.5 pb-1 text-sm font-extrabold text-foreground">{t('profile.filters.category')}</h3>
          <ul className="flex flex-col gap-0.5">
            {codes.map((c) => (
              <li key={c}>
                <CaseFiltre coche={coches.includes(c)} libelle={t('common.licenceTitle', { code: c, name: t(`permis.${c}.filtre`) })} nombre={nombre(c)} icone={ICONES_PERMIS[c]} pastille="text-muted-foreground" onChange={(oui) => setCoches((x) => (oui ? [...x, c] : x.filter((v) => v !== c)))} />
              </li>
            ))}
          </ul>
        </section>
        <section className="flex flex-col gap-1 border-t border-border pt-3">
          <h3 className="px-1.5 pb-1 text-sm font-extrabold text-foreground">{t('profile.schedule.session')}</h3>
          <ul className="flex flex-col gap-0.5">
            {PERIODES_SESSION.map((p) => (
              <li key={p}>
                <CaseFiltre coche={periodes.includes(p)} libelle={t(`profile.schedule.periodes.${p}`)} nombre={nombrePeriode(p)} onChange={(oui) => setPeriodes((x) => (oui ? [...x, p] : x.filter((v) => v !== p)))} />
              </li>
            ))}
          </ul>
        </section>
        <Button variant="secondary" className="w-full" onClick={reinitialiser}>
          <RotateCcw aria-hidden />
          {t('profile.schedule.reinitialiser')}
        </Button>
      </aside>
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
