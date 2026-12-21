import { createElement, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useMedias, usePermisCatalogue, useSessions } from '@/data/hooks'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/shadcn/table'
import { Lien } from '@/shared/ui/Lien'
import type { AutoEcole, PermisCode } from '@/shared/types'
import { fcfa } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'
import { Carte, RangeePuces, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { ListeCoches, PourquoiNousChoisir } from '@/modules/ecole/auto-ecoles/components/fiche/AsideAutoEcole'
import { ICONES_PERMIS } from '@/modules/ecole/auto-ecoles/autoEcolePermis'
import { BadgeCheck, CalendarDays, CarFront, Check, Clock, Info, ListChecks, MapPin } from 'lucide-react'
import { parDate, permisDe, prixDe, sessionDays, sessionDuration, sessionHours, TYPES_FORMATION, type TypeFormation } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'
import { GalerieEtablissement, LigneInfo } from '@/modules/ecole/etablissements/components/fiche/OngletsEtablissement'
import { demoDate } from '@/shared/utils/dates'

/** Une puce « Catégorie de permis » : toutes, ou un permis. */
type ChoixPermis = 'tous' | PermisCode

/** Le code d'un permis dans une pastille bleu pâle (« A »). */
function CodePermis({ code, rond }: { code: PermisCode; rond?: boolean }) {
  return (
    <span aria-hidden className={rond ? 'grid size-6 flex-none place-items-center rounded-full bg-card text-meta font-extrabold text-primary-strong' : 'grid size-[30px] flex-none place-items-center rounded-md bg-primary-tint text-meta font-extrabold text-primary-strong'}>
      {code}
    </span>
  )
}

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

/* --- 3. Tarifs -------------------------------------------------------------- */

/** Onglet « Tarifs » : son prix pour chaque permis (formation complète), puis ce que comprend son tarif. */
export function TarifsAutoEcole({ a }: { a: AutoEcole }) {
  const { t } = useTranslation('driving-schools')
  const codes = permisDe(a)
  return (
    <Carte>
      <TitreCarte>{t('profile.prices.title')}</TitreCarte>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {codes.map((c) => (
          <div key={c} className="flex min-w-0 flex-col gap-1 rounded-md border border-border p-3.5">
            <CodePermis code={c} />
            <b className="mt-1 text-ui leading-snug text-foreground">{t('common.licenceTitle', { code: c, name: t(`permis.${c}.name`) })}</b>
            <span className="text-meta text-muted-foreground">{t('profile.prices.fullTraining')}</span>
            <b className="mt-0.5 text-xl font-extrabold text-primary">{prixDe(a, c) ? fcfa(prixDe(a, c)!) : t('profile.prices.surDemande')}</b>
          </div>
        ))}
      </div>
      <p className="text-meta text-muted-foreground">
        <Trans t={t} i18nKey="profile.prices.note" components={{ lien: <Lien to={ROUTES.drivingSchool(a.id, 'planning')} className="font-bold text-primary no-underline hover:underline" /> }} />
      </p>
      {a.inclus.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('profile.prices.includedTitle')}</TitreCarte>
          <ListeCoches elements={a.inclus} className="flex flex-col gap-2" />
        </>
      )}
    </Carte>
  )
}

/* --- 4. Planning ------------------------------------------------------------ */

/** Onglet « Planning » : puces Catégorie, ses prochaines sessions (tableau ; cartes sur téléphone), la plus proche. */
export function PlanningAutoEcole({ a }: { a: AutoEcole }) {
  const { t } = useTranslation('driving-schools')
  const codes = permisDe(a)
  const sessions = parDate(useSessions(a.id).filter((s) => a.permis.includes(s.permis)))
  const [categorie, setCategorie] = useState<ChoixPermis>('tous')
  const liste = sessions.filter((s) => categorie === 'tous' || s.permis === categorie)
  const prochaine = sessions[0]
  const nom = (c: PermisCode) => t('common.licenceTitle', { code: c, name: t(`permis.${c}.name`) })
  const horaires = (h: string[]) => `${sessionDays(t, h[0] ?? '')} · ${sessionHours(t, h[1] ?? '')}`
  return (
    <Carte>
      <TitreCarte>{t('profile.headers.schedule.title')}</TitreCarte>
      <p className="text-sm text-muted-foreground">{t('profile.headers.schedule.subtitle')}</p>
      <PucesPermis codes={codes} valeur={categorie} onChange={setCategorie} />
      <TitreCarte niveau={3} className="mt-1">
        {t('profile.schedule.title')}
      </TitreCarte>
      {liste.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">{t('profile.filters.aucuneSession')}</p>
      ) : (
        <>
          <Table className="max-sm:hidden">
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
              {liste.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-bold">{nom(s.permis)}</TableCell>
                  <TableCell>{demoDate(s.debut)}</TableCell>
                  <TableCell>{horaires(s.horaires)}</TableCell>
                  <TableCell>{sessionDuration(t, s.duree)}</TableCell>
                  <TableCell>
                    <Badge variant="green">{t('common.places', { count: s.places })}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ul className="flex flex-col sm:hidden">
            {liste.map((s) => (
              <li key={s.id} className="flex flex-col gap-1 border-t border-border py-3 text-sm">
                <b className="text-foreground">{nom(s.permis)}</b>
                <span className="text-muted-foreground">{t('profile.schedule.debut', { date: demoDate(s.debut), duree: sessionDuration(t, s.duree) })}</span>
                <span className="text-muted-foreground">{horaires(s.horaires)}</span>
                <Badge variant="green" className="self-start">
                  {t('common.places', { count: s.places })}
                </Badge>
              </li>
            ))}
          </ul>
        </>
      )}
      {prochaine && (
        <p className="flex items-center justify-between gap-3 rounded-md bg-primary-wash px-3.5 py-3 text-sm text-foreground">
          {t('profile.schedule.nextIntake')}
          <b className="text-primary">{demoDate(prochaine.debut)}</b>
        </p>
      )}
    </Carte>
  )
}
