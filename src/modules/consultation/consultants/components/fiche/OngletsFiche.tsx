import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { parseISO } from 'date-fns'
import { Award, BadgeCheck, Briefcase, CalendarCheck, CircleCheck, GraduationCap, Languages, MessageSquareText, Scale, Trophy } from 'lucide-react'
import { usePublications, type ConsultantResume } from '@/data/hooks'
import { useCollection } from '@/data'
import { CarteService } from '@/modules/consultation/consultants/components/CarteService'
import { useDelaiLisible, useIndicateurs } from '@/modules/consultation/consultants/hooks/useIndicateurs'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { PublicationDuFil } from '@/modules/communaute/accueil/components/PublicationDuFil'
import { ligneExpert } from '@/modules/communaute/accueil/accueilFil'
import { ArticleAvis, AucunAvis, ReponseAvis, ResumeAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { Carte, Fait, TitreCarte } from '@/shared/blocs/Fiche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { Lien } from '@/shared/ui/Lien'
import { creneauxLibres, dateEtHeure, reservable } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import type { ServiceConsultant, TypeService } from '@/shared/types'
import { MODES_INTERVENTION, TYPES_SERVICE, type AnneesExperience } from '@/shared/utils/consultation'
import { dateRelative, formaterDate, dateReponse } from '@/shared/utils/dates'
import { fcfa, num } from '@/shared/utils/format'

/** Un mois des données (« 2016-01 ») écrit dans la langue choisie (« janv. 2016 »). */
const mois = (m: string) => formaterDate(parseISO(`${m}-01`), 'moisAnnee')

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
 * domaines d'expertise, avec à côté sa formation, ses certifications et ses
 * langues ; puis ses disponibilités et ses tarifs côte à côte ; enfin ses
 * expertises vérifiées par YIBOLO.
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
  const langues = c.langues ?? []
  return (
    <>
      <Carte className="gap-4 p-5 md:flex-row md:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {c.apropos && (
            <div className="flex flex-col gap-2">
              <TitreCarte>{t('apropos')}</TitreCarte>
              <p className="text-sm break-words whitespace-pre-line text-foreground-soft">{c.apropos}</p>
            </div>
          )}
          <div className="flex flex-col gap-2.5">
            <TitreCarte>{t('domaines')}</TitreCarte>
            <ul className="flex flex-wrap gap-1.5">
              {c.domainesNoms.map((d) => (
                <li key={d}>
                  <Badge variant="gray">{d}</Badge>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {(titres.length > 0 || langues.length > 0) && (
          <dl className="flex shrink-0 flex-col divide-y divide-border border-border max-md:border-t md:w-72 md:border-l md:pl-6">
            {titres.map((f) => (
              <div key={f.cle} className="flex flex-col gap-2 py-3 first:pt-0 max-md:first:pt-4">
                <dt className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                    <f.icone className="size-4" aria-hidden />
                  </span>
                  {t(`enBrefFaits.${f.cle as 'formation'}`)}
                </dt>
                {f.lignes.map((l) => (
                  <dd key={l.intitule} className="flex gap-2 pl-9">
                    {f.cle === 'certifications' && <BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-label={t('certifieeYibolo')} />}
                    <span className="flex min-w-0 flex-col">
                      <span className="text-sm leading-snug font-semibold break-words text-foreground-soft">{l.intitule}</span>
                      {l.detail && <span className="text-xs break-words text-muted-foreground">{l.detail}</span>}
                    </span>
                  </dd>
                ))}
              </div>
            ))}
            {langues.length > 0 && (
              <div className="flex flex-col gap-2 py-3 last:pb-0">
                <dt className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                    <Languages className="size-4" aria-hidden />
                  </span>
                  {t('enBrefFaits.langues')}
                </dt>
                <dd className="flex flex-wrap gap-1.5 pl-9">
                  {langues.map((l) => (
                    <Badge key={l} variant="gray">
                      {l}
                    </Badge>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        )}
      </Carte>
      <div className="grid gap-2 sm:gap-3 md:grid-cols-2">
        <Disponibilites c={c} apercu={apercu} />
        <TarifsEnBref c={c} />
      </div>
      {expertises.length > 0 && (
        <Carte className="gap-1 p-5">
          <TitreCarte>{t('expertises')}</TitreCarte>
          {expertises.map((e) => (
            <article key={e.id} className="flex flex-col gap-1.5 border-t border-border py-3.5 first-of-type:border-t-0">
              <span className="flex flex-wrap items-center gap-2">
                <BadgeCheck className="size-[18px] shrink-0 text-success" aria-hidden />
                <b className="text-base break-words text-foreground">{e.titre}</b>
                <Badge variant="blue">{tc(`consultation.niveaux.${e.niveau}`)}</Badge>
              </span>
              <span className="text-meta text-muted-foreground">
                {[domaines.find((d) => d.id === e.domaine)?.nom, t('anneesPratique', { count: e.annees })].filter(Boolean).join(' · ')}
              </span>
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
      <TitreCarte>{t('tarifs')}</TitreCarte>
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

/** Les disponibilités : les prochains jours ouverts (puces), et les créneaux libres du jour choisi (disponibilités moins rendez-vous). */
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
      <TitreCarte>{t('titre')}</TitreCarte>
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
            <Badge variant="gray">{formaterDate(h, 'heure')}</Badge>
          </li>
        ))}
      </ul>
      {!apercu && c.services.some(reservable) && (
        <Button asChild variant="link" size="sm" className="self-start px-0">
          <Lien to={ROUTES.reserver(c.id)}>{t('reserver')}</Lien>
        </Button>
      )}
    </Carte>
  )
}

/** Les indicateurs de performance (image du client) : missions réalisées, clients satisfaits, délai moyen de réponse. Un chiffre inconnu ne s'affiche pas. */
function IndicateursPerformance({ expertId }: { expertId: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche.indicateurs' })
  const ind = useIndicateurs(expertId)
  const delai = useDelaiLisible()
  const lignes = [
    t('realisees', { count: ind.realisees }),
    ind.satisfaits !== undefined && t('satisfaits', { pct: num(ind.satisfaits) }),
    ind.delaiReponse !== undefined && t('delai', { delai: delai(ind.delaiReponse) }),
  ].filter((l): l is string => !!l)
  return (
    <Carte className="gap-2 p-4">
      <TitreCarte className="text-base">{t('titre')}</TitreCarte>
      <ul className="flex flex-col gap-2">
        {lignes.map((l) => (
          <li key={l} className="flex items-start gap-2 text-sm text-foreground-soft">
            <CircleCheck className="mt-0.5 size-4 shrink-0 fill-success text-card" aria-hidden />
            {l}
          </li>
        ))}
      </ul>
    </Carte>
  )
}

const FILTRES_SERVICES = ['tous', ...TYPES_SERVICE] as const

/** Onglet « Services & Tarifs » : les services en ligne, filtrés par type (dans l'adresse). */
export function OngletServices({ c, apercu = false }: { c: ConsultantResume; apercu?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const [params, setParams] = useParametresRecherche()
  const filtre = FILTRES_SERVICES.find((f) => f === params.get('type')) ?? 'tous'
  if (c.services.length === 0) return <Vide texte={t('vide.services')} />
  const nombre = (f: (typeof FILTRES_SERVICES)[number]) => (f === 'tous' ? c.services.length : c.services.filter((s) => s.type === f).length)
  return (
    <Carte className="gap-3 p-5">
      <RangeePuces
        ariaLabel={t('filtreAria')}
        valeur={filtre}
        onChange={(v) => setParams((p) => (v === 'tous' ? p.delete('type') : p.set('type', v), p))}
        options={FILTRES_SERVICES.filter((f) => nombre(f) > 0).map((f) => ({ valeur: f, libelle: t(`filtreServices.${f}`, { n: nombre(f) }) }))}
      />
      <div className="grid gap-2.5 md:grid-cols-2">
        {c.services
          .filter((s) => filtre === 'tous' || s.type === (filtre as TypeService))
          .map((s) => (
            <CarteService key={s.id} s={s} action={!apercu && <ActionService c={c} s={s} />} />
          ))}
      </div>
      {!apercu && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <span className="flex min-w-0 flex-col">
            <b className="text-base text-foreground">{t('surMesure.titre')}</b>
            <span className="text-sm text-muted-foreground">{t('surMesure.texte', { nom: c.nom })}</span>
          </span>
          <Button asChild variant="secondary">
            <Lien to={ROUTES.demander(c.id)}>{t('surMesure.bouton')}</Lien>
          </Button>
        </div>
      )}
    </Carte>
  )
}

/** L'action d'un service sur la page publique : le réserver (un créneau, une date, un pack), ou demander un devis. */
function ActionService({ c, s }: { c: ConsultantResume; s: ServiceConsultant }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche.actionService' })
  if (!reservable(s))
    return (
      <Button asChild size="sm" variant="secondary">
        <Lien to={ROUTES.demander(c.id, s.id)}>{t('devis')}</Lien>
      </Button>
    )
  return (
    <Button asChild size="sm">
      <Lien to={ROUTES.reserver(c.id, s.id)}>{s.type === 'pack' ? t('pack') : s.type === 'formation' ? t('formation') : s.forfait ? t('forfait') : t('reserver')}</Lien>
    </Button>
  )
}

/** Onglet « Expérience » : son parcours, du plus récent au plus ancien. */
export function OngletExperience({ c }: { c: ConsultantResume }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const experiences = useCollection('experiencesConsultant')
    .filter((x) => x.expertId === c.id)
    .toSorted((a, b) => b.debut.localeCompare(a.debut))
  if (experiences.length === 0) return <Vide texte={t('vide.experience')} />
  return (
    <Carte className="gap-1 p-5">
      <TitreCarte>{t('experience')}</TitreCarte>
      {experiences.map((x) => (
        <article key={x.id} className="flex gap-3 border-t border-border py-3.5 first-of-type:border-t-0">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-wash text-primary">
            <Briefcase className="size-5" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-base break-words text-foreground">{x.poste}</b>
            <span className="text-sm font-semibold break-words text-foreground-soft">
              {x.organisation} · {x.ville}
            </span>
            <span className="text-meta text-muted-foreground">{t('periode', { debut: mois(x.debut), fin: x.fin ? mois(x.fin) : t('aujourdhui') })}</span>
            <p className="text-sm break-words text-muted-foreground">{x.description}</p>
          </span>
        </article>
      ))}
    </Carte>
  )
}

/** Onglet « Réalisations » : les missions qu'il met en avant, avec leurs résultats. */
export function OngletRealisations({ c }: { c: ConsultantResume }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const realisations = useCollection('realisationsConsultant')
    .filter((x) => x.expertId === c.id)
    .toSorted((a, b) => b.annee.localeCompare(a.annee))
  if (realisations.length === 0) return <Vide texte={t('vide.realisations')} />
  return (
    <div className="grid gap-2.5 md:grid-cols-2">
      {realisations.map((r) => (
        <Carte key={r.id} className="gap-2 p-4">
          <span className="flex items-center gap-2 text-meta font-bold text-primary-strong">
            <Trophy className="size-4" aria-hidden />
            {[r.secteur, r.annee].join(' · ')}
          </span>
          <TitreCarte niveau={3} className="text-base">
            {r.titre}
          </TitreCarte>
          <span className="text-meta text-muted-foreground">{r.client}</span>
          <p className="text-sm break-words text-foreground-soft">{r.description}</p>
          {r.resultats.length > 0 && (
            <div className="flex flex-col gap-1">
              <b className="text-meta text-foreground">{t('resultats')}</b>
              <ul className="flex flex-col gap-1">
                {r.resultats.map((x) => (
                  <li key={x} className="flex items-start gap-1.5 text-sm text-foreground-soft">
                    <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Carte>
      ))}
    </div>
  )
}

/** Onglet « Avis clients » : la note (calculée), la répartition des étoiles, les avis et les réponses du consultant. */
export function OngletAvis({ c }: { c: ConsultantResume }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  if (c.nbAvis === 0) return <AucunAvis texte={t('vide.avis')} />
  const repartition = [5, 4, 3, 2, 1].map((e) => ({ etoiles: e, pct: Math.round((c.avis.filter((a) => a.note === e).length / c.nbAvis) * 100) }))
  return (
    <Carte className="gap-3 p-5">
      <ResumeAvis note={c.note} nombre={t('nombreAvis', { count: c.nbAvis })} repartition={repartition} />
      {c.avis.map((a) => (
        <ArticleAvis key={a.id} avatar={a.avatar} nom={a.nom} meta={[a.service, dateRelative(a.le)].filter(Boolean).join(' · ')} note={a.note} texte={a.texte}>
          {a.reponse && <ReponseAvis titre={t('reponse', { nom: c.nom })} date={dateReponse(a.reponse.le)} texte={a.reponse.texte} />}
        </ArticleAvis>
      ))}
    </Carte>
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

/** La colonne de droite : le prix de départ, et « En bref » (expérience, ce qu'il propose, modes, langues, ville). */
export function ColonneConsultant({ c, apercu = false }: { c: ConsultantResume; apercu?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { t: tc } = useTranslation()
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === c.id)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === c.id)
  const [maintenant] = useState(() => new Date())
  // Le prochain créneau libre d'une heure (ses disponibilités, moins ses rendez-vous).
  const prochain = creneauxLibres(dispo, rendezVous, 60, maintenant)[0]?.heures[0]
  const peutReserver = c.services.some(reservable)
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
            <span className="flex flex-col gap-2 max-lg:hidden">
              {peutReserver && (
                <Button asChild>
                  <Lien to={ROUTES.reserver(c.id)}>{t('reserver')}</Lien>
                </Button>
              )}
              <Button asChild variant="secondary">
                <Lien to={ROUTES.demander(c.id)}>
                  <MessageSquareText aria-hidden /> {t('demander')}
                </Lien>
              </Button>
            </span>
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
        <TitreCarte className="text-base">{t('enBref')}</TitreCarte>
        {c.experience && <Fait libelle={t('experience')} valeur={tc(`consultation.experiences.${c.experience as AnneesExperience}`)} />}
        {types.length > 0 && <Fait libelle={t('propose')} valeur={types.map((x) => tc(`consultation.typesServicePluriel.${x}`)).join(', ')} />}
        {modes.length > 0 && <Fait libelle={t('modes')} valeur={modes.map((m) => tc(`consultation.modesCourts.${m}`)).join(', ')} />}
        {c.langues && c.langues.length > 0 && <Fait libelle={t('langues')} valeur={c.langues.join(', ')} />}
        <Fait libelle={t('ville')} valeur={c.ville} />
        {c.nbAvis > 0 && <Fait libelle={t('onglets.avis', { n: c.nbAvis })} valeur={`★ ${num(Math.round(c.note * 10) / 10)}`} />}
      </Carte>
      <IndicateursPerformance expertId={c.id} />
    </>
  )
}

