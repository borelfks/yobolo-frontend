import { createElement, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Award,
  BookOpen,
  BookOpenText,
  Briefcase,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Factory,
  FileText,
  TrendingUp,
  Clock,
  GraduationCap,
  Info,
  Languages,
  Layers,
  ListChecks,
  Monitor,
  Phone,
  Target,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { LogoMarque } from '@/shared/blocs/LogoMarque'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import type { Etablissement, Formation, SemestreProgramme } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'
import { BoutonFavori, Carte, MentionVerifie, NoteCourte, RangeePuces, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/shadcn/accordion'
import { demoDate, formaterDate } from '@/shared/utils/dates'
import { estCoursDeLangue, niveauxDuCours } from '@/shared/utils/coursLangue'
import { Fait } from '@/shared/blocs/Fiche'
import { useAccords } from '@/data/hooks'
import { lienTelephone, lienWhatsApp } from '@/shared/utils/liens'
import { modeCours } from '@/modules/ecole/etablissements/schoolListing'
import { iconeMetier, teinteDebouche } from '@/shared/utils/iconesMetiers'

/** Une partie d'onglet que l'établissement n'a pas encore renseignée. */
function PasRenseigne() {
  const { t } = useTranslation('schools')
  return <p className="text-ui text-muted-foreground">{t('formationDetail.vide')}</p>
}

/** Une liste avec une coche verte devant chaque ligne (objectifs, débouchés de l'onglet Détails). */
function ListeCochee({ lignes }: { lignes: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {lignes.map((o, i) => (
        <li key={i} className="flex min-w-0 gap-2.5 text-sm [overflow-wrap:anywhere] text-foreground-soft">
          <CircleCheck className="mt-0.5 size-[18px] shrink-0 fill-success text-card" aria-hidden />
          <span className="min-w-0">{o}</span>
        </li>
      ))}
    </ul>
  )
}

/** Un encadré de l'onglet Détails (« Objectifs », « Débouchés professionnels ») : son titre avec son icône, puis la liste cochée. */
function EncadreDetails({ icone: Icone, titre, lignes }: { icone: LucideIcon; titre: string; lignes: string[] }) {
  return (
    <section className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-border p-4">
      <TitreCarte niveau={3} className="flex items-center gap-2">
        <Icone className="size-5 shrink-0 text-primary" aria-hidden />
        {titre}
      </TitreCarte>
      <ListeCochee lignes={lignes} />
    </section>
  )
}

/**
 * Onglet « Détails » (maquette « BTS Comptabilité & Gestion », 2026-12-21) :
 * « Présentation de la formation », les faits en tuiles (diplôme, durée, cours
 * en couleur, domaine ; un cours de langue : langue, niveaux, attestation,
 * horaires, formules…), puis « Objectifs » et « Débouchés professionnels »
 * côte à côte, cochés en vert. Pas de frais (refusés).
 */
export function DetailsFormation({ f, cours }: { f: Formation; cours: string }) {
  const { t } = useTranslation('schools')
  const { t: tc } = useTranslation()
  const objectifs = f.objectifs ?? []
  const debouches = f.debouches ?? []
  // Un cours de langue (centre linguistique) : attestation, formules, mode d'enseignement, public, examens préparés, test de niveau.
  const langue = estCoursDeLangue(f)
  const formules = (f.formules ?? []).map((x) => tc(`coursLangue.formules.${x}`)).join(', ')
  const publics = (f.publics ?? []).map((x) => tc(`coursLangue.publics.${x}`)).join(', ')
  const examens = f.examens ?? []
  const mode = modeCours(f.mode)
  const duree = f.volumeHoraire ? t('formationDetail.cours.dureeHeures', { duree: t('shared.months', { count: f.dureeMois }), heures: num(f.volumeHoraire) }) : t('shared.months', { count: f.dureeMois })
  const valeurCours = (
    <Badge variant={mode.badge} className="mt-0.5">
      {cours}
    </Badge>
  )
  return (
    <>
      <TitreCarte className="flex items-center gap-2">
        <Info className="size-5 shrink-0 text-primary" aria-hidden />
        {langue ? t('formationDetail.cours.presentation') : t('formationDetail.details.presentationTitle')}
      </TitreCarte>
      <p className="text-ui leading-[1.7] [overflow-wrap:anywhere] whitespace-pre-line text-foreground-soft">{f.description}</p>
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 xl:grid-cols-4">
        {langue ? (
          <>
            <Fait icone={<Languages />} libelle={t('formationDetail.cours.langue')} valeur={f.filiere} />
            <Fait icone={<GraduationCap />} libelle={t('formationDetail.cours.niveaux')} valeur={niveauxDuCours(f)} />
            <Fait icone={<Award />} libelle={t('formationDetail.cours.attestation')} valeur={f.diplome} />
            <Fait icone={<Clock />} libelle={t('formationDetail.details.duree')} valeur={duree} />
            <Fait icone={<mode.icone />} libelle={t('formationDetail.cours.horaires')} valeur={valeurCours} />
            {formules && <Fait icone={<ListChecks />} libelle={t('formationDetail.cours.formules')} valeur={formules} />}
            {f.modalite && <Fait icone={<Monitor />} libelle={t('formationDetail.cours.modalite')} valeur={tc(`coursLangue.modalites.${f.modalite}`)} />}
            {publics && <Fait icone={<Users />} libelle={t('formationDetail.cours.publics')} valeur={publics} />}
          </>
        ) : (
          <>
            <Fait icone={<GraduationCap />} libelle={t('formationDetail.details.diplome')} valeur={f.diplome} />
            <Fait icone={<Clock />} libelle={t('formationDetail.details.duree')} valeur={duree} />
            <Fait icone={<mode.icone />} libelle={t('formationDetail.details.cours')} valeur={valeurCours} />
            <Fait icone={<Layers />} libelle={t('formation.domaine')} valeur={f.domaine ?? f.filiere} />
          </>
        )}
      </div>
      {langue && examens.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('formationDetail.cours.examens')}</TitreCarte>
          <div className="flex flex-wrap gap-2">
            {examens.map((x) => (
              <Badge key={x} variant="blue" className="h-auto min-h-[30px] rounded-sm px-3 py-1 text-meta">
                {x}
              </Badge>
            ))}
          </div>
        </>
      )}
      {langue && f.testNiveau && (
        <p className="flex items-center gap-2.5 text-sm font-semibold text-foreground-soft">
          <CircleCheck className="size-[18px] shrink-0 fill-success text-card" aria-hidden />
          {t('formationDetail.cours.testNiveau')}
        </p>
      )}
      {(objectifs.length > 0 || debouches.length > 0) && (
        <div className={cn('grid gap-3', objectifs.length > 0 && debouches.length > 0 && 'md:grid-cols-2')}>
          {objectifs.length > 0 && <EncadreDetails icone={Target} titre={t('formationDetail.details.objectives')} lignes={objectifs} />}
          {debouches.length > 0 && <EncadreDetails icone={Briefcase} titre={t('formationDetail.details.outcomes')} lignes={debouches} />}
        </div>
      )}
    </>
  )
}

/**
 * Onglet « Programme » (maquette, 2026-12-21), en deux cartes comme les
 * Débouchés : à gauche « Aperçu du programme » (durée, cours, volume horaire
 * calculé à partir des semestres) ; à droite « Programme détaillé » : une
 * pastille par année, avec autant de semestres que l'école en saisit
 * (« 1ère année (S1 – S3) », plage calculée), puis chaque semestre qui se
 * déplie (le premier ouvert) : ses matières, son nombre d'unités et ses heures.
 * Sans semestre saisi : « pas encore renseigné ».
 */
export function ProgrammeFormation({ f, cours, semestres }: { f: Formation; cours: string; semestres: SemestreProgramme[] }) {
  const { t } = useTranslation('schools')
  const annees = [...new Set(semestres.map((s) => s.annee))]
  const [choisie, setAnnee] = useState(annees[0] ?? '')
  const annee = annees.includes(choisie) ? choisie : (annees[0] ?? '')
  const siens = semestres.filter((s) => s.annee === annee)
  const total = semestres.reduce((n, s) => n + s.heures, 0)
  // Une année a autant de semestres que l'école en saisit : la plage (« S1 – S3 ») est calculée
  // d'après les numéros de ses semestres ; sans numéro, leur nombre (« 3 semestres »).
  const libelleAnnee = (a: string) => {
    const nom = a.replace(/\s*\(S\d.*\)\s*$/, '')
    const liste = semestres.filter((s) => s.annee === a)
    const numeros = liste.map((s) => Number(/(\d+)\s*$/.exec(s.semestre)?.[1]))
    if (numeros.some((n) => !n)) return t('formationDetail.programme.anneeSemestres', { annee: nom, count: liste.length })
    const debut = Math.min(...numeros)
    const fin = Math.max(...numeros)
    return debut === fin ? t('formationDetail.programme.anneeUnSemestre', { annee: nom, n: debut }) : t('formationDetail.programme.anneePlage', { annee: nom, debut, fin })
  }
  const mode = modeCours(f.mode)
  return (
    <div className="flex min-w-0 flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:items-start lg:gap-4">
      <Carte className="min-w-0 gap-3">
        <TitreCarte className="flex items-center gap-2">
          <BookOpen className="size-5 shrink-0 text-primary" aria-hidden />
          {t('formationDetail.programme.overview')}
        </TitreCarte>
        <div className="flex flex-col gap-2">
          <Fait icone={<Clock />} libelle={t('formationDetail.programme.duree')} valeur={t('shared.months', { count: f.dureeMois })} />
          <Fait icone={<mode.icone />} libelle={t('formationDetail.programme.cours')} valeur={cours} />
          {total > 0 && <Fait icone={<Layers />} libelle={t('formationDetail.programme.volume')} valeur={t('formationDetail.programme.hours', { count: total, n: num(total) })} />}
        </div>
      </Carte>
      <Carte className="min-w-0 gap-3">
        <TitreCarte className="flex items-center gap-2">
          <BookOpenText className="size-5 shrink-0 text-primary" aria-hidden />
          {t('formationDetail.programme.detailed')}
        </TitreCarte>
        {semestres.length === 0 ? (
          <PasRenseigne />
        ) : (
          <>
            {annees.length > 1 && <RangeePuces ariaLabel={t('formationDetail.programme.annees')} valeur={annee} onChange={setAnnee} options={annees.map((a) => ({ valeur: a, libelle: libelleAnnee(a) }))} />}
            {/* Une autre année : ses semestres, le premier ouvert. */}
            <Accordion key={annee} type="multiple" defaultValue={siens.slice(0, 1).map((s) => s.id)} className="flex flex-col gap-2">
              {siens.map((s) => (
                <AccordionItem key={s.id} value={s.id} className="overflow-hidden rounded-lg border border-border">
                  <AccordionTrigger className="items-center bg-primary-wash px-4 py-3 hover:text-primary-strong">{s.semestre}</AccordionTrigger>
                  <AccordionContent className="grid gap-3 px-4 pt-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
                    <ul className="flex list-disc flex-col gap-1.5 pl-[18px] text-sm leading-normal break-words text-foreground-soft marker:text-primary">
                      {s.ue.map((u) => (
                        <li key={u}>{u}</li>
                      ))}
                    </ul>
                    <div className="flex flex-col gap-2 text-sm font-semibold text-foreground sm:border-l sm:border-border sm:pl-6">
                      <span className="flex items-center gap-2">
                        <CalendarDays className="size-[18px] shrink-0 text-primary" aria-hidden />
                        {t('formationDetail.programme.units', { count: s.ue.length })}
                      </span>
                      {s.heures > 0 && (
                        <span className="flex items-center gap-2">
                          <Clock className="size-[18px] shrink-0 text-primary" aria-hidden />
                          {t('formationDetail.programme.hours', { count: s.heures, n: num(s.heures) })}
                        </span>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </>
        )}
      </Carte>
    </div>
  )
}

/**
 * Onglet « Conditions d’admission » (maquette, 2026-12-21) : le titre et sa
 * phrase ; à gauche, en tuiles, le niveau requis, le mode de sélection et la
 * date limite d'inscription ; à droite, séparées par un trait, les pièces à
 * fournir, chacune cochée et « Obligatoire » en rouge. Tout vient de ce que
 * l'école a saisi pour la formation ; un bloc vide ne s'affiche pas.
 */
export function AdmissionFormation({ f }: { f: Formation }) {
  const { t } = useTranslation('schools')
  const pieces = f.pieces ?? []
  return (
    <>
      <TitreCarte className="flex items-center gap-2">
        <GraduationCap className="size-5 shrink-0 text-primary" aria-hidden />
        {t('formationDetail.admission.title')}
      </TitreCarte>
      <p className="text-sm text-foreground-soft">{t('formationDetail.admission.intro', { name: f.nom })}</p>
      <div className={cn('flex flex-col gap-4', pieces.length > 0 && 'md:grid md:grid-cols-2 md:gap-6')}>
        <div className="flex min-w-0 flex-col gap-2">
          <Fait icone={<Award />} libelle={t('formationDetail.admission.niveau')} valeur={f.niveau} />
          {f.selection && <Fait icone={<Users />} libelle={t('formationDetail.admission.selection')} valeur={f.selection} />}
          {f.dateLimite && <Fait icone={<CalendarDays />} libelle={t('formationDetail.aside.deadline')} valeur={formaterDate(f.dateLimite, 'longueSimple')} />}
        </div>
        {pieces.length > 0 && (
          <section className="flex min-w-0 flex-col gap-2 md:border-l md:border-border md:pl-6">
            <TitreCarte niveau={3} className="flex items-center gap-2">
              <FileText className="size-5 shrink-0 text-primary" aria-hidden />
              {t('formationDetail.admission.documents')}
            </TitreCarte>
            <ul className="flex flex-col gap-2">
              {pieces.map((p, i) => (
                <li key={i} className="flex min-w-0 items-center gap-2.5 rounded-lg bg-muted px-3 py-2.5 text-sm">
                  <CircleCheck className="size-[18px] shrink-0 fill-primary text-card" aria-hidden />
                  <span className="min-w-0 flex-1 font-semibold break-words text-foreground">{p}</span>
                  <Badge variant="red" className="shrink-0">
                    {t('formationDetail.admission.required')}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}

/**
 * Onglet « Débouchés » (maquette « Débouchés », 2026-12-21), en trois colonnes
 * avec celle de l'établissement : « Métiers accessibles », chaque métier sur sa
 * ligne avec son icône (couleurs à la suite) ; au milieu « Secteurs qui
 * recrutent » en tuiles et « Évolution de carrière », les postes en étapes. Tout vient de ce
 * que l'école a saisi ; une partie vide ne s'affiche pas.
 */
export function DebouchesFormation({ f }: { f: Formation }) {
  const { t } = useTranslation('schools')
  const debouches = f.debouches ?? []
  const secteurs = f.secteurs ?? []
  const carriere = f.carriere ?? []
  if (debouches.length + secteurs.length + carriere.length === 0)
    return (
      <Carte>
        <PasRenseigne />
      </Carte>
    )
  const metiers =
    debouches.length > 0 ? (
      <Carte className="min-w-0 gap-3">
        <TitreCarte className="flex items-center gap-2">
          <Briefcase className="size-5 shrink-0 text-primary" aria-hidden />
          {t('formationDetail.debouches.jobsTitle')}
        </TitreCarte>
        <p className="text-sm text-foreground-soft">{t('formationDetail.debouches.jobsIntro')}</p>
        <ul className="flex flex-col gap-2">
          {debouches.map((m, i) => (
            <li key={i} className="flex min-w-0 items-center gap-3 rounded-lg bg-muted px-3 py-2.5">
              <span className={cn('grid size-10 shrink-0 place-items-center rounded-md', teinteDebouche(i).pastille)}>{createElement(iconeMetier(m), { className: 'size-5', 'aria-hidden': true })}</span>
              <b className="min-w-0 text-sm break-words text-foreground">{m}</b>
            </li>
          ))}
        </ul>
      </Carte>
    ) : null
  const secteursCarte =
    secteurs.length > 0 ? (
      <Carte className="@container min-w-0 gap-3">
        <TitreCarte className="flex items-center gap-2">
          <Factory className="size-5 shrink-0 text-primary" aria-hidden />
          {t('formationDetail.debouches.sectors')}
        </TitreCarte>
        <ul className="grid grid-cols-2 gap-2 @[26rem]:grid-cols-4">
          {secteurs.map((x, i) => (
            <li key={i} className="flex min-w-0 flex-col items-center justify-center gap-2 rounded-lg bg-muted px-2 py-3.5 text-center">
              {createElement(iconeMetier(x), { className: 'size-7 text-primary', 'aria-hidden': true })}
              <span className="w-full text-meta leading-tight font-bold break-words hyphens-auto text-foreground">{x}</span>
            </li>
          ))}
        </ul>
      </Carte>
    ) : null
  // L'évolution de carrière : 4 étapes par ligne, reliées par des flèches, quand la carte est assez large ; sinon l'une sous l'autre ; un mot trop long pour sa tuile se coupe avec un trait d'union (césure de la langue de la page).
  const carriereCarte =
    carriere.length > 0 ? (
      <Carte className="@container min-w-0 gap-3">
        <TitreCarte className="flex items-center gap-2">
          <TrendingUp className="size-5 shrink-0 text-primary" aria-hidden />
          {t('formationDetail.debouches.career')}
        </TitreCarte>
        <p className="text-sm text-foreground-soft">{t('formationDetail.debouches.careerIntro')}</p>
        {/* 4 étapes par ligne, comme les secteurs ; une 5ᵉ commence une nouvelle ligne. Une flèche relie deux étapes d'une même ligne (vers le bas quand la carte est étroite). */}
        <ol className="grid grid-cols-1 gap-y-6 @[26rem]:grid-cols-4 @[26rem]:gap-x-6 @[26rem]:gap-y-3">
          {carriere.map((poste, i) => (
            <li key={i} className="relative min-w-0">
              <div className={cn('flex h-full min-w-0 items-center gap-3 overflow-hidden rounded-lg px-3 py-3 @[26rem]:flex-col @[26rem]:justify-center @[26rem]:gap-2 @[26rem]:px-1.5 @[26rem]:pt-4 @[26rem]:pb-0 @[26rem]:text-center', teinteDebouche(i).fond)}>
                {createElement(iconeMetier(poste), { className: cn('size-7 shrink-0', teinteDebouche(i).texte), 'aria-hidden': true })}
                <b className="min-w-0 text-meta leading-tight break-words hyphens-auto text-foreground @[26rem]:w-full @[26rem]:pb-3">{poste}</b>
                <span aria-hidden className={cn('hidden h-1 w-3/4 shrink-0 rounded-full @[26rem]:mt-auto @[26rem]:mb-2 @[26rem]:block', teinteDebouche(i).trait)} />
              </div>
              {i < carriere.length - 1 && (
                <ChevronRight
                  className={cn(
                    'absolute -bottom-[22px] left-1/2 size-5 -translate-x-1/2 rotate-90 text-primary',
                    '@[26rem]:top-1/2 @[26rem]:-right-[21px] @[26rem]:bottom-auto @[26rem]:left-auto @[26rem]:size-4 @[26rem]:translate-x-0 @[26rem]:-translate-y-1/2 @[26rem]:rotate-0',
                    i % 4 === 3 && '@[26rem]:hidden',
                  )}
                  aria-hidden
                />
              )}
            </li>
          ))}
        </ol>
      </Carte>
    ) : null
  const milieu = secteursCarte || carriereCarte
  return (
    // Comme la maquette, trois colonnes : les métiers, puis les secteurs et l'évolution de carrière l'un sous l'autre (la colonne de l'établissement est à droite).
    <div className={cn('flex min-w-0 flex-col gap-2 lg:grid lg:items-start lg:gap-4', metiers && milieu && 'lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]')}>
      {metiers}
      {milieu && (
        <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
          {secteursCarte}
          {carriereCarte}
        </div>
      )}
    </div>
  )
}

/**
 * La colonne de droite d'une formation (maquette, 2026-12-21) : l'établissement
 * (photo, nom, note, « Établissement vérifié ») qui mène à sa fiche ; « Ajouter
 * aux favoris », « Contacter l’établissement » (WhatsApp s'il l'a coché, sinon
 * ses coordonnées) et son numéro ; la prochaine rentrée et la date limite ;
 * plus d'« Autres formations de l’établissement » (retirées le 2026-12-21).
 * `contacts` faux (l'école les cache) : ni Contacter ni numéro. Dans l'aperçu
 * de sa propre page : ni carte sur soi-même, ni boutons. Pas de préinscription (masquée).
 */
export function AsideFormation({ f, e, contact, fiche, apercu = false }: { f: Formation; e: Etablissement; /** Où mènent les coordonnées quand l'école n'a pas WhatsApp ; absent : contacts cachés. */ contact?: string; fiche: string; apercu?: boolean }) {
  const { t } = useTranslation('schools')
  const verifie = useAccords(e.id).length > 0
  const langue = estCoursDeLangue(f)
  return (
    <>
      {!apercu && (
        <Carte className="gap-3 p-4">
          <Lien to={fiche} className="group flex min-w-0 items-center gap-3 text-foreground no-underline">
            <img src={e.photoFiche ?? e.image} alt="" className="size-[84px] shrink-0 rounded-md bg-border object-cover" />
            <span className="flex min-w-0 flex-col gap-1">
              <b className="text-ui leading-tight [overflow-wrap:anywhere] group-hover:text-primary group-hover:underline">{e.nom}</b>
              <NoteCourte note={e.note} nbAvis={e.avis} className="text-sm" />
              {verifie && <MentionVerifie />}
            </span>
          </Lien>
          <div className="flex flex-col gap-2">
            <BoutonFavori id={f.id} kind="formation" className="w-full" />
            {contact &&
              (e.whatsapp !== false ? (
                <Button asChild variant="secondary">
                  <a href={lienWhatsApp(e.telephone)} target="_blank" rel="noreferrer">
                    <LogoMarque marque="whatsapp" />
                    {t('formationDetail.aside.contact')}
                  </a>
                </Button>
              ) : (
                <Button asChild variant="secondary">
                  <Lien to={contact}>{t('formationDetail.aside.contact')}</Lien>
                </Button>
              ))}
            {contact && (
              <Button asChild variant="outline">
                <a href={lienTelephone(e.telephone)} aria-label={t('formationDetail.aside.appeler', { numero: e.telephone })}>
                  <Phone aria-hidden />
                  {e.telephone}
                </a>
              </Button>
            )}
          </div>
        </Carte>
      )}
      {(f.rentree || f.dateLimite) && (
        <Carte className="gap-3 p-4">
          {f.rentree && (
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-md bg-primary-wash text-primary">
                <CalendarDays className="size-6" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm text-muted-foreground">{langue ? t('formationDetail.cours.debut') : t('formationDetail.aside.nextIntake')}</span>
                <b className="text-lg leading-tight text-foreground">{demoDate(f.rentree)}</b>
              </span>
            </div>
          )}
          {f.dateLimite && (
            <div className={cn('flex justify-between gap-3 text-sm text-muted-foreground', f.rentree && 'border-t border-border pt-3')}>
              {t('formationDetail.aside.deadline')} <b className="text-right text-foreground">{formaterDate(f.dateLimite, 'moyenne')}</b>
            </div>
          )}
        </Carte>
      )}
    </>
  )
}
