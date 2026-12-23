import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { parseISO, subDays, subMonths } from 'date-fns'
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  CircleCheck,
  Coins,
  Funnel,
  GraduationCap,
  Info,
  Languages,
  Layers,
  MapPin,
  MessageCircleMore,
  MessageSquareText,
  Quote,
  RotateCcw,
  Scale,
  Star,
  Trophy,
  UserRound,
  Video,
} from 'lucide-react'
import { usePublications, type ConsultantResume } from '@/data/hooks'
import { useCollection } from '@/data'
import { LigneService } from '@/modules/consultation/consultants/components/CarteService'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { PublicationDuFil } from '@/modules/communaute/accueil/components/PublicationDuFil'
import { ligneExpert } from '@/modules/communaute/accueil/accueilFil'
import { ArticleAvis, AucunAvis, ReponseAvis, ResumeAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { ChampFiltre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { MenuTri } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { CaseFiltre } from '@/modules/ecole/etablissements/components/liste/Vues'
import { Carte, Fait, TitreCarte } from '@/shared/blocs/Fiche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { Lien } from '@/shared/ui/Lien'
import { creneauxLibres, dateEtHeure } from '@/shared/utils/reservations'
import { cn } from '@/shared/utils/cn'
import { ROUTES } from '@/shared/utils/routes'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import type { ServiceConsultant, TypeService } from '@/shared/types'
import { MODES_INTERVENTION, PRESTATIONS_DEMANDE, TYPES_SERVICE, type AnneesExperience } from '@/shared/utils/consultation'
import { dateRelative, formaterDate, dateReponse } from '@/shared/utils/dates'
import { fcfa, num } from '@/shared/utils/format'

/** Un bloc vide d'un onglet : une phrase, sans cadre inventé. */
function Vide({ texte }: { texte: string }) {
  return (
    <Carte className="p-5">
      <p className="text-sm text-muted-foreground">{texte}</p>
    </Carte>
  )
}

/**
 * Onglet « Profil » (image du client « Profil du consultant ») : à propos et
 * domaines d'expertise, puis sa formation et ses certifications (les langues
 * sont déjà dans l'en-tête et « En bref ») ; ses disponibilités et ses tarifs
 * côte à côte ; enfin ses expertises vérifiées par YIBOLO.
 */
export function OngletProfil({ c, apercu = false }: { c: ConsultantResume; apercu?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { t: tc } = useTranslation()
  const expertises = useCollection('expertisesConsultant').filter((e) => e.expertId === c.id && e.statut === 'Validée')
  const documents = useCollection('documentsConsultant').filter((d) => d.expertId === c.id && d.statut === 'Validée')
  const domaines = useCollection('domainesExpertise')
  // Les diplômes de l'inscription ; les certifications et agréments ajoutés depuis, vérifiés par YIBOLO.
  const titres = [
    { cle: 'formation', icone: GraduationCap, lignes: (c.diplomes ?? []).map((d) => ({ intitule: d.intitule, detail: [d.organisme, d.annee].filter(Boolean).join(' · ') })) },
    { cle: 'certifications', icone: Award, lignes: documents.map((d) => ({ intitule: d.intitule, detail: [d.organisme, d.annee].filter(Boolean).join(' · ') })) },
  ].filter((f) => f.lignes.length > 0)
  const enTete = (Icone: typeof Award, titre: string, nombre: number) => (
    <dt className="flex items-center gap-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
        <Icone className="size-4" aria-hidden />
      </span>
      <b className="text-sm text-foreground">{titre}</b>
      <Badge variant="gray">{nombre}</Badge>
    </dt>
  )
  return (
    <>
      <Carte className="gap-4 p-5">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {c.apropos && (
            <div className="flex flex-col gap-2">
              <TitreCarte icone={UserRound}>{t('apropos')}</TitreCarte>
              <p className="text-sm break-words whitespace-pre-line text-foreground-soft">{c.apropos}</p>
            </div>
          )}
          <div className="flex flex-col gap-2.5">
            <TitreCarte icone={Layers}>{t('domaines')}</TitreCarte>
            <ul className="flex flex-wrap gap-1.5">
              {c.domainesNoms.map((d) => (
                <li key={d}>
                  <Badge variant="gray">{d}</Badge>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {titres.length > 0 && (
          <dl className="grid gap-5 border-t border-border pt-4 md:grid-cols-2">
            {titres.map((f) => (
              <div key={f.cle} className="flex min-w-0 flex-col gap-2.5">
                {enTete(f.icone, t(`enBrefFaits.${f.cle as 'formation'}`), f.lignes.length)}
                {f.lignes.map((l) => (
                  <dd key={l.intitule} className="flex items-start gap-2">
                    {f.cle === 'certifications' ? <BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-label={t('certifieeYibolo')} /> : <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />}
                    <span className="flex min-w-0 flex-col">
                      <span className="text-sm leading-snug font-semibold break-words text-foreground">{l.intitule}</span>
                      {l.detail && <span className="text-xs break-words text-muted-foreground">{l.detail}</span>}
                    </span>
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        )}
      </Carte>
      <div className="grid gap-2 sm:gap-3 md:grid-cols-2">
        <Disponibilites c={c} apercu={apercu} />
        <TarifsEnBref c={c} />
      </div>
      {expertises.length > 0 && (
        <Carte className="gap-1 p-5">
          <TitreCarte icone={BadgeCheck}>{t('expertises')}</TitreCarte>
          {expertises.map((e) => (
            <article key={e.id} className="flex flex-col gap-1.5 border-t border-border py-3.5 first-of-type:border-t-0">
              <span className="flex flex-wrap items-center gap-2">
                <BadgeCheck className="size-[18px] shrink-0 text-success" aria-hidden />
                <b className="text-base break-words text-foreground">{e.titre}</b>
                <Badge variant="blue">{tc(`consultation.niveaux.${e.niveau}`)}</Badge>
              </span>
              <span className="text-meta text-muted-foreground">{[domaines.find((d) => d.id === e.domaine)?.nom, t('anneesPratique', { count: e.annees })].filter(Boolean).join(' · ')}</span>
              <p className="text-sm break-words text-foreground-soft">{e.description}</p>
              <ul className="flex flex-wrap gap-1.5">
                {e.competences.map((k) => (
                  <li key={k}>
                    <Badge variant="gray">{k}</Badge>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </Carte>
      )}
    </>
  )
}

/** Les tarifs en bref : trois services et leur prix, puis « Voir tous les services ». */
function TarifsEnBref({ c }: { c: ConsultantResume }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { prix } = useTextesService()
  if (c.services.length === 0) return null
  const ordre = (s: ServiceConsultant) => TYPES_SERVICE.indexOf(s.type)
  const services = c.services.toSorted((a, b) => ordre(a) - ordre(b) || (a.tarif ?? Infinity) - (b.tarif ?? Infinity))
  return (
    <Carte className="gap-2 p-5">
      <TitreCarte icone={Coins}>{t('tarifs')}</TitreCarte>
      <ul>
        {services.slice(0, 3).map((s) => (
          <li key={s.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-t border-border py-2 text-sm first:border-t-0">
            <span className="min-w-0 break-words text-foreground-soft">{s.titre}</span>
            <b className="shrink-0 text-foreground">{prix(s)}</b>
          </li>
        ))}
      </ul>
      {c.services.length > 3 && (
        <Button asChild variant="link" size="sm" className="self-start px-0">
          <Lien to={ROUTES.consultant(c.id, 'services')}>{t('tousServices', { count: c.services.length })}</Lien>
        </Button>
      )}
    </Carte>
  )
}

/** Les disponibilités : les prochains jours ouverts (puces), et les créneaux libres du jour choisi (disponibilités moins rendez-vous) ; un créneau ouvre « Demander une consultation » avec ce créneau coché. */
function Disponibilites({ c, apercu }: { c: ConsultantResume; apercu: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche.dispos' })
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === c.id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === c.id)
  const [maintenant] = useState(() => new Date())
  const [choisi, setChoisi] = useState(0)
  const jours = creneauxLibres(dispo, rendezVous, 60, maintenant).slice(0, 5)
  if (jours.length === 0) return null
  const jour = jours[Math.min(choisi, jours.length - 1)]
  return (
    <Carte className="gap-3 p-5">
      <TitreCarte icone={CalendarDays}>{t('titre')}</TitreCarte>
      <ToggleGroup type="single" variant="outline" value={String(choisi)} onValueChange={(v) => v && setChoisi(Number(v))} aria-label={t('jours')} className="flex flex-wrap justify-start gap-1.5">
        {jours.map((j, i) => (
          <ToggleGroupItem key={j.jour.toISOString()} value={String(i)} className="h-auto flex-col gap-0 px-2.5 py-1.5 text-xs">
            <b className="first-letter:uppercase">{formaterDate(j.jour, 'jourSemaine').slice(0, 3)}</b>
            <span>{formaterDate(j.jour, 'jourMois')}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <span className="text-meta text-muted-foreground">{t('creneaux')}</span>
      <ul className="flex flex-wrap gap-1.5">
        {jour.heures.slice(0, 6).map((h) => (
          <li key={h.toISOString()}>
            {apercu ? (
              <Badge variant="gray">{formaterDate(h, 'heure')}</Badge>
            ) : (
              <Lien
                to={ROUTES.demander(c.id, undefined, h.toISOString())}
                aria-label={t('creneauAria', { quand: dateEtHeure(h.toISOString()) })}
                className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground-soft hover:bg-primary-soft hover:text-primary"
              >
                {formaterDate(h, 'heure')}
              </Lien>
            )}
          </li>
        ))}
      </ul>
      {!apercu && (
        <Button asChild variant="link" size="sm" className="self-start px-0">
          <Lien to={ROUTES.demander(c.id)}>{t('demander')}</Lien>
        </Button>
      )}
    </Carte>
  )
}

const FILTRES_SERVICES = ['tous', ...TYPES_SERVICE] as const

/**
 * Onglet « Services & Tarifs », organisé comme l'image du client
 * (2026-12-23), sur toute la largeur (sans la colonne de droite) : à gauche
 * « Filtrer les services » (le domaine, puis les types de prestation à cocher,
 * avec leur nombre ; dans l'adresse, `?domaine=`, `?type=` ; « Réinitialiser
 * les filtres ») et « Besoin d’une
 * offre sur mesure ? » ; à côté, « Tous les services et tarifs (n) », un
 * service par ligne. Sur téléphone, le domaine et les types au-dessus de la
 * liste, et l'offre sur mesure dessous.
 */
export function OngletServices({ c, apercu = false }: { c: ConsultantResume; apercu?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { t: tc } = useTranslation()
  const [params, setParams] = useParametresRecherche()
  const domaines = useCollection('domainesExpertise')
  const coches = params.getAll('type').filter((v): v is TypeService => (TYPES_SERVICE as readonly string[]).includes(v))
  const domaine = params.get('domaine') ?? ''
  if (c.services.length === 0) return <Vide texte={t('vide.services')} />
  // Les nombres suivent le domaine choisi ; le domaine, les types cochés.
  const duDomaine = c.services.filter((s) => !domaine || s.domaine === domaine)
  const nombre = (f: (typeof FILTRES_SERVICES)[number]) => (f === 'tous' ? duDomaine.length : duDomaine.filter((s) => s.type === f).length)
  const optionsDomaine = [...new Set(c.services.map((s) => s.domaine).filter((d): d is string => !!d))]
    .map((d) => ({ valeur: d, libelle: domaines.find((x) => x.id === d)?.nom ?? d, nombre: c.services.filter((s) => s.domaine === d && (coches.length === 0 || coches.includes(s.type))).length }))
    .toSorted((a, b) => a.libelle.localeCompare(b.libelle))
  const choisirDomaine = (v: string) => setParams((p) => (v ? p.set('domaine', v) : p.delete('domaine'), p))
  const champDomaine = optionsDomaine.length > 0 && <ChampFiltre icone={Briefcase} libelle={t('domaine')} tous={t('tousDomaines')} valeur={domaine} groupes={[{ options: optionsDomaine }]} onChange={choisirDomaine} />
  const types = TYPES_SERVICE.filter((f) => nombre(f) > 0)
  const cocher = (valeurs: string[]) =>
    setParams((p) => {
      p.delete('type')
      valeurs.forEach((v) => p.append('type', v))
      return p
    })
  const reinitialiser = () =>
    setParams((p) => {
      p.delete('type')
      p.delete('domaine')
      return p
    })
  const affiches = duDomaine.filter((s) => coches.length === 0 || coches.includes(s.type))
  return (
    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:items-start lg:gap-4">
      <aside aria-label={t('filtrerServices')} className="flex min-w-0 flex-col gap-2 max-lg:order-last lg:sticky lg:top-24">
        <Carte className="hidden gap-3 p-3 lg:flex">
          <TitreCarte icone={Funnel} className="border-b border-border px-1.5 pb-3 text-base">
            {t('filtrerServices')}
          </TitreCarte>
          {champDomaine}
          <section className="flex flex-col gap-1">
            <h3 className="px-1.5 pb-1 text-sm font-extrabold text-foreground">{t('typePrestation')}</h3>
            <ul className="flex flex-col gap-0.5">
              {types.map((f) => (
                <li key={f}>
                  <CaseFiltre coche={coches.includes(f)} libelle={tc(`consultation.typesServicePluriel.${f}`)} nombre={nombre(f)} onChange={(oui) => cocher(oui ? [...coches, f] : coches.filter((v) => v !== f))} />
                </li>
              ))}
            </ul>
          </section>
          <Button variant="secondary" className="w-full" onClick={reinitialiser}>
            <RotateCcw aria-hidden />
            {t('reinitialiser')}
          </Button>
        </Carte>
        {!apercu && (
          <Carte className="gap-2 p-4">
            <TitreCarte icone={CalendarDays} niveau={3} className="text-base">
              {t('surMesure.titre')}
            </TitreCarte>
            <p className="text-sm text-muted-foreground">{t('surMesure.texte', { nom: c.nom })}</p>
            <Button asChild variant="secondary" className="w-full">
              <Lien to={ROUTES.demander(c.id)}>{t('surMesure.bouton')}</Lien>
            </Button>
          </Carte>
        )}
      </aside>
      <Carte className="min-w-0 gap-3 p-5">
        <TitreCarte icone={Layers}>{t('tousLesServices', { n: c.services.length })}</TitreCarte>
        <RangeePuces
          ariaLabel={t('filtreAria')}
          valeur={coches[0] ?? 'tous'}
          onChange={(v) => cocher(v === 'tous' ? [] : [v])}
          options={FILTRES_SERVICES.filter((f) => nombre(f) > 0).map((f) => ({ valeur: f, libelle: t(`filtreServices.${f}`, { n: nombre(f) }) }))}
          className="lg:hidden"
        />
        {champDomaine && <div className="lg:hidden">{champDomaine}</div>}
        <div className="flex flex-col gap-2.5">
          {affiches.map((s) => (
            <LigneService key={s.id} s={s} action={!apercu && <ActionService c={c} s={s} />} />
          ))}
        </div>
      </Carte>
    </div>
  )
}

/**
 * L'action d'un service sur la page publique : une formation mène à sa page
 * (ses sessions, « S’inscrire ») ; une consultation ou un pack se demande avec
 * ce service déjà choisi (le consultant répond avec un créneau et un prix).
 */
function ActionService({ c, s }: { c: ConsultantResume; s: ServiceConsultant }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  if (s.type === 'formation')
    return (
      <Button asChild size="sm">
        <Lien to={ROUTES.formationConsultant(s.id)}>{t('voirSessions')}</Lien>
      </Button>
    )
  return (
    <Button asChild size="sm">
      <Lien to={ROUTES.demander(c.id, s.id)}>{t('demanderService')}</Lien>
    </Button>
  )
}

/**
 * Onglet « Expérience », organisé comme l'image du client (2026-12-23), sur
 * toute la largeur : à gauche son « Parcours professionnel » en frise (du plus
 * récent au plus ancien : « Depuis 2017 », « 2012 – 2017 », le poste,
 * l'entreprise et la ville, ce qu'il y faisait) ; au milieu « Missions et
 * projets clés » (ses 3 dernières réalisations, avec leur premier résultat, et
 * « Voir toutes les réalisations ») ; à droite ses domaines d'expertise, des
 * extraits des avis de ses clients (« Références ») et les secteurs de ses
 * réalisations (« Clients et secteurs »). Un bloc sans donnée ne s'affiche pas.
 */
export function OngletExperience({ c }: { c: ConsultantResume }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { t: tc } = useTranslation()
  const experiences = useCollection('experiencesConsultant')
    .filter((x) => x.expertId === c.id)
    .toSorted((a, b) => b.debut.localeCompare(a.debut))
  const realisations = useCollection('realisationsConsultant')
    .filter((x) => x.expertId === c.id)
    .toSorted((a, b) => b.annee.localeCompare(a.annee) || a.titre.localeCompare(b.titre))
  if (experiences.length === 0 && realisations.length === 0) return <Vide texte={t('vide.experience')} />
  const annee = (d: string) => d.slice(0, 4)
  const periode = (debut: string, fin?: string) => (fin ? t('periode', { debut: annee(debut), fin: annee(fin) }) : t('experienceTab.depuis', { annee: annee(debut) }))
  // Des extraits d'avis de ses clients : les mieux notés, puis les plus récents.
  const references = c.avis
    .filter((a) => a.note >= 4)
    .toSorted((x, y) => y.note - x.note || y.le.localeCompare(x.le))
    .slice(0, 2)
  const secteurs = [...new Set(realisations.map((r) => r.secteur))].map((s) => ({ s, n: realisations.filter((r) => r.secteur === s).length }))
  return (
    <div className="flex flex-col gap-2 sm:gap-3 lg:grid lg:grid-cols-[280px_minmax(0,1fr)_280px] lg:items-start lg:gap-4">
      {experiences.length > 0 && (
        <Carte className="gap-4 p-5">
          <TitreCarte icone={CalendarDays}>{t('experienceTab.parcours')}</TitreCarte>
          <ol className="flex flex-col">
            {experiences.map((x, i) => (
              <li key={x.id} className="relative flex gap-3 pb-5 last:pb-0">
                {/* La frise : un rond par poste, relié au suivant ; le poste actuel en couleur. */}
                {i < experiences.length - 1 && <span aria-hidden className="absolute top-5 bottom-0 left-[9px] w-0.5 bg-border" />}
                <span aria-hidden className={cn('relative mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 bg-card', !x.fin ? 'border-primary' : 'border-input')}>
                  {!x.fin && <span className="size-2 rounded-full bg-primary" />}
                </span>
                <div className={cn('flex min-w-0 flex-1 flex-col gap-0.5', !x.fin && 'rounded-md bg-primary-wash p-2.5 -mt-1.5')}>
                  <b className={cn('text-sm', !x.fin ? 'text-primary' : 'text-foreground')}>{periode(x.debut, x.fin)}</b>
                  <span className="text-sm font-extrabold break-words text-foreground">{x.poste}</span>
                  <span className="text-meta break-words text-foreground-soft">
                    {x.organisation} · {x.ville}
                  </span>
                  <p className="text-meta break-words text-muted-foreground">{x.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </Carte>
      )}
      {realisations.length > 0 && (
        <Carte className="min-w-0 gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TitreCarte icone={Trophy}>{t('experienceTab.missionsCles')}</TitreCarte>
            <Button asChild variant="link" size="sm" className="px-0">
              <Lien to={ROUTES.consultant(c.id, 'realisations')}>
                {t('experienceTab.voirToutes', { count: realisations.length })} <ArrowRight aria-hidden />
              </Lien>
            </Button>
          </div>
          <ul className="flex flex-col gap-2.5">
            {realisations.slice(0, 3).map((r) => (
              <li key={r.id} className="flex gap-3 rounded-lg border border-border p-3">
                <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-wash text-primary">
                  <Trophy className="size-5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <b className="text-sm leading-snug font-extrabold break-words text-foreground">{r.titre}</b>
                  <span className="text-meta text-muted-foreground">{[r.prestation && tc(`consultation.prestationsService.${r.prestation}`), r.secteur, r.annee].filter(Boolean).join(' · ')}</span>
                  {r.resultats[0] && (
                    <span className="flex items-center gap-1.5 self-start rounded-md bg-success-soft px-2 py-0.5 text-meta font-semibold break-words text-success">
                      <CircleCheck className="size-3.5 shrink-0" aria-hidden />
                      {r.resultats[0]}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Carte>
      )}
      <div className="flex min-w-0 flex-col gap-2 sm:gap-3 lg:gap-4">
        {c.domainesNoms.length > 0 && (
          <Carte className="gap-3 p-5">
            <TitreCarte icone={Layers} className="text-base">
              {t('domaines')}
            </TitreCarte>
            <ul className="flex flex-wrap gap-1.5">
              {c.domainesNoms.map((d) => (
                <li key={d}>
                  <Badge variant="blue">{d}</Badge>
                </li>
              ))}
            </ul>
          </Carte>
        )}
        {references.length > 0 && (
          <Carte className="gap-3 p-5">
            <TitreCarte icone={Award} className="text-base">
              {t('experienceTab.references')}
            </TitreCarte>
            {references.map((a) => (
              <figure key={a.id} className="flex flex-col gap-1.5 rounded-md bg-primary-wash p-3">
                <blockquote className="flex gap-2 text-sm text-foreground-soft">
                  <Quote className="size-4 shrink-0 fill-primary text-primary" aria-hidden />
                  <p className="break-words">{a.texte}</p>
                </blockquote>
                <figcaption className="text-meta font-bold text-foreground">— {a.nom}</figcaption>
              </figure>
            ))}
          </Carte>
        )}
        {secteurs.length > 0 && (
          <Carte className="gap-3 p-5">
            <TitreCarte icone={Building2} className="text-base">
              {t('experienceTab.clientsSecteurs')}
            </TitreCarte>
            <ul className="flex flex-wrap gap-1.5">
              {secteurs.map(({ s, n }) => (
                <li key={s}>
                  <Badge variant="gray">
                    {s} · {n}
                  </Badge>
                </li>
              ))}
            </ul>
          </Carte>
        )}
      </div>
    </div>
  )
}

const TRIS_REALISATIONS = ['recentes', 'anciennes'] as const

/**
 * Onglet « Réalisations », organisé comme l'image du client (2026-12-23), sur
 * toute la largeur : à gauche « Filtrer les réalisations » (domaine, type de
 * mission à cocher, année,
 * « Réinitialiser les filtres ») ; à côté « Mes principales réalisations (n) »,
 * « Trier par » (plus récentes, plus anciennes), une ligne par réalisation :
 * son titre, le client, le domaine, le secteur, l'année, la description et ses
 * résultats en pastilles. Dans l'adresse (`?domaine=`, `?mission=`, `?annee=`, `?tri=`).
 */
export function OngletRealisations({ c }: { c: ConsultantResume }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { t: ts } = useTranslation('schools')
  const { t: tc } = useTranslation()
  const [params, setParams] = useParametresRecherche()
  const toutes = useCollection('realisationsConsultant').filter((x) => x.expertId === c.id)
  const domaines = useCollection('domainesExpertise')
  const nomDomaine = (id?: string) => domaines.find((d) => d.id === id)?.nom
  if (toutes.length === 0) return <Vide texte={t('vide.realisations')} />
  const domaine = params.get('domaine') ?? ''
  const annee = params.get('annee') ?? ''
  const missions = params.getAll('mission')
  const tri = TRIS_REALISATIONS.find((x) => x === params.get('tri')) ?? 'recentes'
  const liste = toutes
    .filter((r) => (!domaine || r.domaine === domaine) && (!annee || r.annee === annee) && (missions.length === 0 || (!!r.prestation && missions.includes(r.prestation))))
    .toSorted((x, y) => (tri === 'anciennes' ? x.annee.localeCompare(y.annee) : y.annee.localeCompare(x.annee)) || x.titre.localeCompare(y.titre))
  // Les choix et leur nombre (chacun suit l'autre filtre).
  const options = (cle: 'domaine' | 'annee') =>
    [...new Set(toutes.map((r) => r[cle]).filter((v): v is string => !!v))]
      .map((v) => ({ valeur: v, libelle: (cle === 'domaine' ? nomDomaine(v) : undefined) ?? v, nombre: toutes.filter((r) => r[cle] === v && (cle === 'domaine' ? !annee || r.annee === annee : !domaine || r.domaine === domaine)).length }))
      .toSorted((x, y) => (cle === 'annee' ? y.valeur.localeCompare(x.valeur) : x.libelle.localeCompare(y.libelle)))
  const choisir = (cle: string) => (v: string) => setParams((p) => (v ? p.set(cle, v) : p.delete(cle), p))
  const reinitialiser = () =>
    setParams((p) => {
      p.delete('domaine')
      p.delete('mission')
      p.delete('annee')
      return p
    })
  // Les types de mission présents, avec leur nombre (suivant le domaine et l'année).
  const typesMission = PRESTATIONS_DEMANDE.filter((x) => toutes.some((r) => r.prestation === x)).map((x) => ({
    valeur: x,
    libelle: tc(`consultation.prestationsService.${x}`),
    nombre: toutes.filter((r) => r.prestation === x && (!domaine || r.domaine === domaine) && (!annee || r.annee === annee)).length,
  }))
  const cocherMission = (valeurs: string[]) =>
    setParams((p) => {
      p.delete('mission')
      valeurs.forEach((v) => p.append('mission', v))
      return p
    })
  const champDomaine = <ChampFiltre icone={Briefcase} libelle={t('realisationsFiltres.domaine')} tous={t('realisationsFiltres.tousDomaines')} valeur={domaine} groupes={[{ options: options('domaine') }]} onChange={choisir('domaine')} />
  const champAnnee = <ChampFiltre icone={CalendarDays} libelle={t('realisationsFiltres.annee')} tous={t('realisationsFiltres.toutesAnnees')} valeur={annee} groupes={[{ options: options('annee') }]} onChange={choisir('annee')} />
  return (
    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start lg:gap-4">
      <aside aria-label={t('realisationsFiltres.titre')} className="hidden lg:sticky lg:top-24 lg:block">
        <Carte className="gap-3 p-3">
          <TitreCarte icone={Funnel} className="border-b border-border px-1.5 pb-3 text-base">
            {t('realisationsFiltres.titre')}
          </TitreCarte>
          {champDomaine}
          {typesMission.length > 0 && (
            <section className="flex flex-col gap-1">
              <h3 className="px-1.5 pb-1 text-sm font-extrabold text-foreground">{t('realisationsFiltres.mission')}</h3>
              <ul className="flex flex-col gap-0.5">
                {typesMission.map((x) => (
                  <li key={x.valeur}>
                    <CaseFiltre coche={missions.includes(x.valeur)} libelle={x.libelle} nombre={x.nombre} onChange={(oui) => cocherMission(oui ? [...missions, x.valeur] : missions.filter((v) => v !== x.valeur))} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {champAnnee}
          <Button variant="secondary" className="w-full" onClick={reinitialiser}>
            <RotateCcw aria-hidden />
            {t('reinitialiser')}
          </Button>
        </Carte>
      </aside>
      <Carte className="min-w-0 gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TitreCarte icone={Trophy}>{t('realisationsFiltres.liste', { n: toutes.length })}</TitreCarte>
          <MenuTri
            libelle={ts('fiche.avis.trier')}
            valeur={tri}
            options={TRIS_REALISATIONS.map((x) => ({ valeur: x, libelle: t(`realisationsFiltres.tris.${x}`) }))}
            onChange={(v) => setParams((p) => (v === 'recentes' ? p.delete('tri') : p.set('tri', v), p))}
          />
        </div>
        {/* Sur téléphone, sans la colonne : le domaine et l'année au-dessus de la liste. */}
        <div className="grid gap-2 sm:grid-cols-2 lg:hidden">
          {champDomaine}
          {typesMission.length > 0 && (
            <ChampFiltre icone={Layers} libelle={t('realisationsFiltres.mission')} tous={t('realisationsFiltres.toutesMissions')} valeur={missions[0] ?? ''} groupes={[{ options: typesMission }]} onChange={(v) => cocherMission(v ? [v] : [])} />
          )}
          {champAnnee}
        </div>
        {liste.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('realisationsFiltres.aucune')}</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {liste.map((r) => (
              <article key={r.id} className="flex gap-3.5 rounded-lg border border-border p-3.5">
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-lg bg-primary-wash text-primary">
                  <Trophy className="size-6" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <h3 className="text-base leading-snug font-extrabold break-words text-foreground">{r.titre}</h3>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <UserRound className="size-4" aria-hidden />
                      {r.client}
                    </span>
                    {r.prestation && (
                      <span className="flex items-center gap-1.5">
                        <Layers className="size-4" aria-hidden />
                        {tc(`consultation.prestationsService.${r.prestation}`)}
                      </span>
                    )}
                    {nomDomaine(r.domaine) && (
                      <span className="flex items-center gap-1.5">
                        <Briefcase className="size-4" aria-hidden />
                        {nomDomaine(r.domaine)}
                      </span>
                    )}
                    <span className="flex items-center gap-1.5">
                      <Building2 className="size-4" aria-hidden />
                      {r.secteur}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="size-4" aria-hidden />
                      {r.annee}
                    </span>
                  </span>
                  <p className="text-sm break-words text-foreground-soft">{r.description}</p>
                  {r.resultats.length > 0 && (
                    <ul aria-label={t('resultats')} className="flex flex-wrap gap-1.5 pt-0.5">
                      {r.resultats.map((x) => (
                        <li key={x} className="flex items-center gap-1.5 rounded-md bg-success-soft px-2.5 py-1 text-meta font-semibold break-words text-success">
                          <CircleCheck className="size-3.5 shrink-0" aria-hidden />
                          {x}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </Carte>
    </div>
  )
}

const PERIODES_AVIS = ['j30', 'm3', 'm12'] as const
const TRIS_AVIS = ['recents', 'note'] as const
const AVIS_PAR_PAGE = 5

/**
 * Onglet « Avis clients », sur le modèle de l'onglet Avis d'une école (mêmes
 * blocs, demande du 2026-12-23), sur toute la largeur : en haut la note globale
 * et la répartition des étoiles ; à gauche « Filtrer les avis » (le type de mission : le service
 * noté, à cocher, avec son nombre ; la période ; « Réinitialiser les
 * filtres ») ; à droite « Avis clients (n) » et « Trier par » (les plus
 * récents, les mieux notés), les avis et les réponses du consultant dans une
 * carte, puis « Voir plus d’avis ». Filtres et tri dans l'adresse
 * (`?mission=`, `?periode=`, `?tri=`).
 */
export function OngletAvis({ c }: { c: ConsultantResume }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { t: ts } = useTranslation('schools')
  const { t: tr } = useTranslation('reviews')
  const [params, setParams] = useParametresRecherche()
  const [maintenant] = useState(() => new Date())
  const [montres, setMontres] = useState(AVIS_PAR_PAGE)
  if (c.nbAvis === 0) return <AucunAvis texte={t('vide.avis')} />
  const repartition = [5, 4, 3, 2, 1].map((e) => ({ etoiles: e, pct: Math.round((c.avis.filter((a) => a.note === e).length / c.nbAvis) * 100) }))
  const missions = params.getAll('mission')
  const periode = PERIODES_AVIS.find((p) => p === params.get('periode')) ?? ''
  const tri = TRIS_AVIS.find((x) => x === params.get('tri')) ?? 'recents'
  const depuis = periode === 'j30' ? subDays(maintenant, 30) : periode === 'm3' ? subMonths(maintenant, 3) : periode === 'm12' ? subMonths(maintenant, 12) : undefined
  const dansPeriode = c.avis.filter((a) => !depuis || parseISO(a.le) >= depuis)
  const filtres = dansPeriode.filter((a) => missions.length === 0 || (a.service && missions.includes(a.service)))
  const liste = tri === 'note' ? filtres.toSorted((x, y) => y.note - x.note || y.le.localeCompare(x.le)) : filtres.toSorted((x, y) => y.le.localeCompare(x.le))
  const reste = liste.length - montres
  // Les types de mission : les services notés (le nombre suit la période choisie).
  const services = [...new Set(c.avis.map((a) => a.service).filter((x): x is string => !!x))].map((x) => ({ valeur: x, nombre: dansPeriode.filter((a) => a.service === x).length })).toSorted((x, y) => y.nombre - x.nombre || x.valeur.localeCompare(y.valeur))
  const modifier = (maj: (p: URLSearchParams) => void) => {
    setMontres(AVIS_PAR_PAGE)
    setParams((p) => {
      maj(p)
      return p
    })
  }
  const cocher = (valeurs: string[]) =>
    modifier((p) => {
      p.delete('mission')
      valeurs.forEach((v) => p.append('mission', v))
    })
  const choisirPeriode = (v: string) => modifier((p) => (v ? p.set('periode', v) : p.delete('periode')))
  const reinitialiser = () => modifier((p) => ['mission', 'periode'].forEach((k) => p.delete(k)))
  const champPeriode = (
    <ChampFiltre
      icone={CalendarDays}
      libelle={t('avisFiltres.periode')}
      tous={t('avisFiltres.periodes.tous')}
      valeur={periode}
      groupes={[{ options: PERIODES_AVIS.map((x) => ({ valeur: x, libelle: t(`avisFiltres.periodes.${x}`) })) }]}
      onChange={choisirPeriode}
    />
  )
  return (
    <div className="flex flex-col gap-4">
      {/* La note globale et la répartition, en haut sur toute la largeur (« remets ce bloc où c'était », 2026-12-23). */}
      <Carte>
        <ResumeAvis note={c.note} nombre={t('nombreAvis', { count: c.nbAvis })} repartition={repartition} />
      </Carte>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start">
        <aside aria-label={t('avisFiltres.titre')} className="hidden lg:sticky lg:top-24 lg:block">
          <Carte className="gap-3 p-3">
            <TitreCarte icone={Funnel} className="border-b border-border px-1.5 pb-3 text-base">
              {t('avisFiltres.titre')}
            </TitreCarte>
            {services.length > 0 && (
              <section className="flex flex-col gap-1">
                <h3 className="px-1.5 pb-1 text-sm font-extrabold text-foreground">{t('avisFiltres.mission')}</h3>
                <ul className="flex flex-col gap-0.5">
                  {services.map((x) => (
                    <li key={x.valeur}>
                      <CaseFiltre coche={missions.includes(x.valeur)} libelle={x.valeur} nombre={x.nombre} onChange={(oui) => cocher(oui ? [...missions, x.valeur] : missions.filter((v) => v !== x.valeur))} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {champPeriode}
            <Button variant="secondary" className="w-full" onClick={reinitialiser}>
              <RotateCcw aria-hidden />
              {t('reinitialiser')}
            </Button>
          </Carte>
        </aside>
        <section aria-labelledby="titre-avis-consultant" className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-0.5">
            <h2 id="titre-avis-consultant" className="flex items-center gap-2.5 text-xl font-extrabold text-foreground">
              <MessageCircleMore className="size-6 shrink-0 text-primary" aria-hidden />
              {t('avisFiltres.liste', { n: c.nbAvis })}
            </h2>
            <MenuTri libelle={ts('fiche.avis.trier')} valeur={tri} options={TRIS_AVIS.map((x) => ({ valeur: x, libelle: t(`avisFiltres.tris.${x}`) }))} onChange={(v) => modifier((p) => (v === 'recents' ? p.delete('tri') : p.set('tri', v)))} />
          </div>
          {/* Sur téléphone, sans la colonne des filtres : le type de mission et la période au-dessus des avis. */}
          <div className="grid gap-2 max-sm:px-4 sm:grid-cols-2 lg:hidden">
            {services.length > 0 && (
              <ChampFiltre
                icone={Briefcase}
                libelle={t('avisFiltres.mission')}
                tous={t('avisFiltres.toutes')}
                valeur={missions[0] ?? ''}
                resume={missions.length > 1 ? missions.join(', ') : undefined}
                groupes={[{ options: services.map((x) => ({ valeur: x.valeur, libelle: x.valeur, nombre: x.nombre })) }]}
                onChange={(v) => cocher(v ? [v] : [])}
              />
            )}
            {champPeriode}
          </div>
          <Carte as="div" className="[&>article:first-child]:border-t-0 [&>article:first-child]:pt-0">
            {liste.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('avisFiltres.aucun')}</p>
            ) : (
              liste.slice(0, montres).map((a) => (
                <ArticleAvis key={a.id} avatar={a.avatar} nom={a.nom} meta={[a.service, dateRelative(a.le)].filter(Boolean).join(' · ')} note={a.note} texte={a.texte}>
                  {a.reponse && <ReponseAvis titre={t('reponse', { nom: c.nom })} date={dateReponse(a.reponse.le)} texte={a.reponse.texte} />}
                </ArticleAvis>
              ))
            )}
          </Carte>
          {reste > 0 && (
            <Button variant="outline" onClick={() => setMontres((n) => n + AVIS_PAR_PAGE)} className="self-center max-sm:mx-4 max-sm:w-[calc(100%-2rem)]">
              {tr('blocs.voirPlus', { n: reste })}
              <ChevronDown className="size-4" aria-hidden />
            </Button>
          )}
        </section>
      </div>
    </div>
  )
}

/** Onglet « Publications » : ce qu'il a publié dans le fil de l'accueil. */
export function OngletPublications({ c }: { c: ConsultantResume }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const publications = useDuConsultant(c.id)
  const domaines = useCollection('domainesExpertise')
  if (publications.length === 0) return <Vide texte={t('vide.publications')} />
  const auteur = { nom: c.nom, photo: c.photo || undefined, role: ligneExpert(c, domaines) }
  return (
    <div className="flex flex-col gap-2.5">
      {publications.map((p) => (
        <PublicationDuFil key={p.id} publication={p} auteur={auteur} />
      ))}
    </div>
  )
}

/** Les publications d'un consultant (publiées, visibles), de la plus récente à la plus ancienne. */
function useDuConsultant(id: string) {
  return usePublications()
    .filter((p) => p.auteurType === 'expert' && p.auteurId === id)
    .toSorted((a, b) => b.publieeLe.localeCompare(a.publieeLe))
}

/** La colonne de droite : le prix de départ, et « En bref » (expérience, ce qu'il propose, modes, langues, ville) ; les indicateurs sont dans l'en-tête (image du client). */
export function ColonneConsultant({ c, apercu = false }: { c: ConsultantResume; apercu?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { t: tc } = useTranslation()
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === c.id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === c.id)
  const [maintenant] = useState(() => new Date())
  // Le prochain créneau libre d'une heure (ses disponibilités, moins ses rendez-vous).
  const prochain = creneauxLibres(dispo, rendezVous, 60, maintenant)[0]?.heures[0]
  const types = TYPES_SERVICE.filter((x) => c.services.some((s) => s.type === x))
  const modes = MODES_INTERVENTION.filter((m) => (c.modes ?? []).includes(m) || c.services.some((s) => s.modes.includes(m)))
  return (
    <>
      {(c.prixMin > 0 || !apercu) && (
        <Carte className="gap-3 p-4">
          {c.prixMin > 0 && (
            <span className="flex flex-col gap-0.5">
              <span className="text-sm text-muted-foreground">{t('aPartirDe')}</span>
              <b className="text-xl font-extrabold text-foreground">{fcfa(c.prixMin)}</b>
            </span>
          )}
          {prochain && (
            <span className="flex items-center gap-2 text-sm font-semibold text-success">
              <CalendarCheck className="size-4 shrink-0" aria-hidden />
              {t('prochain', { quand: dateEtHeure(prochain.toISOString()) })}
            </span>
          )}
          {!apercu && (
            <Button asChild className="max-lg:hidden">
              <Lien to={ROUTES.demander(c.id)}>
                <MessageSquareText aria-hidden /> {t('demander')}
              </Lien>
            </Button>
          )}
          {!apercu && (
            <Button asChild variant="link" className="self-start px-0">
              <Lien to={ROUTES.comparer([c.id])}>
                <Scale aria-hidden /> {t('comparer')}
              </Lien>
            </Button>
          )}
        </Carte>
      )}
      <Carte className="gap-2 p-4">
        <TitreCarte icone={Info} className="text-base">
          {t('enBref')}
        </TitreCarte>
        {c.experience && <Fait icone={<Briefcase />} libelle={t('experience')} valeur={tc(`consultation.experiences.${c.experience as AnneesExperience}`)} />}
        {types.length > 0 && <Fait icone={<Layers />} libelle={t('propose')} valeur={types.map((x) => tc(`consultation.typesServicePluriel.${x}`)).join(', ')} />}
        {modes.length > 0 && <Fait icone={<Video />} libelle={t('modes')} valeur={modes.map((m) => tc(`consultation.modesCourts.${m}`)).join(', ')} />}
        {c.langues && c.langues.length > 0 && <Fait icone={<Languages />} libelle={t('langues')} valeur={c.langues.join(', ')} />}
        <Fait icone={<MapPin />} libelle={t('ville')} valeur={c.ville} />
        {c.nbAvis > 0 && <Fait icone={<Star />} libelle={t('onglets.avis', { n: c.nbAvis })} valeur={`★ ${num(Math.round(c.note * 10) / 10)}`} />}
      </Carte>
    </>
  )
}
