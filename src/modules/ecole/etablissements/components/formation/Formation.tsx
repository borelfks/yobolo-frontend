import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarDays, CircleCheck, Clock, GraduationCap, Languages, Layers } from 'lucide-react'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import type { Etablissement, Formation, SemestreProgramme } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'
import { Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { LigneInfo } from '@/modules/ecole/etablissements/components/fiche/OngletsEtablissement'
import { demoDate, formaterDate } from '@/shared/utils/dates'
import { estCoursDeLangue, niveauxDuCours } from '@/shared/utils/coursLangue'

/** Une tuile « fait » : petit libellé gris, valeur en gras ; une icône facultative dans un carré blanc. */
export function Fait({ libelle, valeur, icone, className }: { libelle?: string; valeur: ReactNode; icone?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5 rounded-md bg-muted p-3', className)}>
      {icone && <span className="grid size-9 flex-none place-items-center rounded-md bg-card text-primary [&_svg]:size-[18px]">{icone}</span>}
      <span className="flex flex-col gap-0.5 text-xs font-semibold text-muted-foreground">
        {libelle}
        <b className="text-sm text-foreground">{valeur}</b>
      </span>
    </div>
  )
}

/** L'établissement d'une formation (ou l'entreprise d'une offre) : logo, nom, type et lieu. */
export function EtablissementDeFormation({ e, infos, taille = 'sm' }: { e: Pick<Etablissement, 'nom' | 'logo' | 'vignette'>; infos: string; taille?: 'sm' | 'md' }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoEcole src={e.logo ?? e.vignette} nom={e.nom} className={cn('flex-none rounded-md border border-border text-xs', taille === 'sm' ? 'size-10' : 'size-12')} />
      <span className="flex flex-col gap-0.5">
        <b className="text-sm leading-[1.3] text-foreground">{e.nom}</b>
        <span className={cn('text-muted-foreground', taille === 'sm' ? 'text-meta' : 'text-xs')}>{infos}</span>
      </span>
    </span>
  )
}

/** Une partie d'onglet que l'établissement n'a pas encore renseignée. */
function PasRenseigne() {
  const { t } = useTranslation('schools')
  return <p className="text-ui text-muted-foreground">{t('formationDetail.vide')}</p>
}

/** Onglet « Détails » : diplôme, durée, cours ; présentation ; objectifs et débouchés quand l'établissement les a publiés. */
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
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Fait libelle={langue ? t('formationDetail.cours.attestation') : t('formationDetail.details.diplome')} valeur={f.diplome} />
        <Fait libelle={t('formationDetail.details.duree')} valeur={t('shared.months', { count: f.dureeMois })} />
        <Fait libelle={langue ? t('formationDetail.cours.horaires') : t('formationDetail.details.cours')} valeur={cours} />
        {langue && formules && <Fait libelle={t('formationDetail.cours.formules')} valeur={formules} />}
        {langue && f.modalite && <Fait libelle={t('formationDetail.cours.modalite')} valeur={tc(`coursLangue.modalites.${f.modalite}`)} />}
        {langue && publics && <Fait libelle={t('formationDetail.cours.publics')} valeur={publics} />}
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
      <TitreCarte>{langue ? t('formationDetail.cours.presentation') : t('formationDetail.details.presentationTitle')}</TitreCarte>
      <p className="text-ui leading-[1.7] [overflow-wrap:anywhere] whitespace-pre-line text-foreground-soft">{f.description}</p>
      {objectifs.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('formationDetail.details.objectives')}</TitreCarte>
          <ul className="flex flex-col gap-2">
            {objectifs.map((o, i) => (
              <li key={i} className="flex min-w-0 gap-2.5 text-sm [overflow-wrap:anywhere] text-foreground-soft">
                <CircleCheck className="mt-0.5 size-[18px] shrink-0 fill-success text-card" aria-hidden />
                <span className="min-w-0">{o}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {debouches.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('formationDetail.details.outcomes')}</TitreCarte>
          <div className="flex flex-wrap gap-2">
            {debouches.map((m, i) => (
              <Badge key={i} variant="gray" className="h-auto min-h-[30px] max-w-full rounded-sm px-3 py-1 text-meta whitespace-normal [overflow-wrap:anywhere]">
                {m}
              </Badge>
            ))}
          </div>
        </>
      )}
    </>
  )
}

/** Onglet « Programme » : aperçu (durée, cours, volume horaire), puis chaque année et ses semestres. */
export function ProgrammeFormation({ f, cours, semestres }: { f: Formation; cours: string; semestres: SemestreProgramme[] }) {
  const { t } = useTranslation('schools')
  if (semestres.length === 0) return <PasRenseigne />
  const annees = [...new Set(semestres.map((s) => s.annee))]
  const total = semestres.reduce((n, s) => n + s.heures, 0)
  return (
    <>
      <TitreCarte>{t('formationDetail.programme.overview')}</TitreCarte>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Fait libelle={t('formationDetail.programme.duree')} valeur={t('shared.months', { count: f.dureeMois })} />
        <Fait libelle={t('formationDetail.programme.cours')} valeur={cours} />
        {total > 0 && <Fait libelle={t('formationDetail.programme.volume')} valeur={t('formationDetail.programme.hours', { count: total, n: num(total) })} />}
      </div>
      <TitreCarte>{t('formationDetail.programme.detailed')}</TitreCarte>
      {annees.map((a) => {
        const siens = semestres.filter((s) => s.annee === a)
        const heures = siens.reduce((n, s) => n + s.heures, 0)
        const ue = siens.reduce((n, s) => n + s.ue.length, 0)
        return (
          <div key={a} className="flex flex-col gap-2">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 rounded-md bg-primary-soft px-3 py-2.5">
              <b className="min-w-0 text-sm [overflow-wrap:anywhere] text-primary-strong">{a}</b>
              <span className="text-meta text-foreground-soft">
                {t('formationDetail.programme.units', { count: ue })}
                {heures > 0 && ` · ${t('formationDetail.programme.hours', { count: heures, n: num(heures) })}`}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {siens.map((s) => (
                <section key={s.id} className="flex flex-col gap-2 rounded-md border border-border p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <b className="min-w-0 text-ui [overflow-wrap:anywhere] text-foreground">{s.semestre}</b>
                    {s.heures > 0 && <span className="shrink-0 text-xs font-bold text-muted-foreground">{t('formation.heuresCourt', { n: s.heures })}</span>}
                  </div>
                  <ul className="flex list-disc flex-col gap-1 pl-[18px] text-sm leading-normal [overflow-wrap:anywhere] text-foreground-soft">
                    {s.ue.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        )
      })}
    </>
  )
}

/** Onglet « Conditions d’admission » : niveau requis, mode de sélection, date limite ; pièces à fournir. */
export function AdmissionFormation({ f }: { f: Formation }) {
  const { t } = useTranslation('schools')
  const pieces = f.pieces ?? []
  return (
    <>
      <TitreCarte>{t('formationDetail.admission.title')}</TitreCarte>
      <p className="text-sm text-foreground-soft">{t('formationDetail.admission.intro', { name: f.nom })}</p>
      <dl>
        <LigneInfo cle={t('formationDetail.admission.niveau')} valeur={f.niveau} />
        {f.selection && <LigneInfo cle={t('formationDetail.admission.selection')} valeur={f.selection} />}
        {f.dateLimite && <LigneInfo cle={t('formationDetail.aside.deadline')} valeur={formaterDate(f.dateLimite, 'longueSimple')} />}
      </dl>
      {pieces.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('formationDetail.admission.documents')}</TitreCarte>
          <ul>
            {pieces.map((p, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border py-3 text-sm">
                <span className="min-w-0 font-semibold [overflow-wrap:anywhere] text-foreground">{p}</span>
                <Badge variant="blue">{t('formationDetail.admission.required')}</Badge>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/** Onglet « Débouchés » : métiers accessibles, secteurs qui recrutent, évolution de carrière ; une partie vide ne s'affiche pas. */
export function DebouchesFormation({ f }: { f: Formation }) {
  const { t } = useTranslation('schools')
  const debouches = f.debouches ?? []
  const secteurs = f.secteurs ?? []
  const carriere = f.carriere ?? []
  if (debouches.length + secteurs.length + carriere.length === 0) return <PasRenseigne />
  return (
    <>
      {debouches.length > 0 && (
        <>
          <TitreCarte>{t('formationDetail.debouches.jobsTitle')}</TitreCarte>
          <p className="text-sm text-foreground-soft">{t('formationDetail.debouches.jobsIntro')}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {debouches.map((m, i) => (
              <Fait key={i} valeur={m} className="min-w-0 [overflow-wrap:anywhere]" />
            ))}
          </div>
        </>
      )}
      {secteurs.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('formationDetail.debouches.sectors')}</TitreCarte>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {secteurs.map((x, i) => (
              <span key={i} className="flex min-w-0 items-center justify-center rounded-md bg-muted p-3 text-center text-meta font-bold [overflow-wrap:anywhere] text-foreground">
                {x}
              </span>
            ))}
          </div>
        </>
      )}
      {carriere.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('formationDetail.debouches.career')}</TitreCarte>
          <p className="text-sm text-foreground-soft">{t('formationDetail.debouches.careerIntro')}</p>
          <ol className="flex flex-wrap items-center gap-2">
            {carriere.map((poste, i) => (
              <li key={i} className="flex min-w-0 items-center gap-2">
                <span className={cn('inline-flex min-h-9 min-w-0 items-center rounded-full px-3.5 py-1.5 text-meta font-bold [overflow-wrap:anywhere]', i === 0 ? 'bg-primary text-primary-foreground' : 'bg-primary-soft text-primary-strong')}>{poste}</span>
                {i < carriere.length - 1 && (
                  <span aria-hidden className="font-extrabold text-input">
                    →
                  </span>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  )
}

/** La colonne de droite d'une formation : prochaine rentrée et date limite, l'établissement, ses autres formations (ces deux cartes : pas dans l'aperçu de sa propre page). */
export function AsideFormation({ f, e, infos, autres, contact, fiche, apercu = false }: { f: Formation; e: Etablissement; infos: string; autres: Formation[]; contact?: string; fiche: string; apercu?: boolean }) {
  const { t } = useTranslation('schools')
  return (
    <>
      <Carte className="p-4">
        {f.rentree && (
          <div className="flex justify-between gap-3 text-sm text-muted-foreground">
            {estCoursDeLangue(f) ? t('formationDetail.cours.debut') : t('formationDetail.aside.nextIntake')} <b className="text-right text-foreground">{demoDate(f.rentree)}</b>
          </div>
        )}
        {f.dateLimite && (
          <div className="flex justify-between gap-3 text-sm text-muted-foreground">
            {t('formationDetail.aside.deadline')} <b className="text-right text-foreground">{formaterDate(f.dateLimite, 'moyenne')}</b>
          </div>
        )}
        {!apercu && contact && (
          <Button asChild size="md">
            <Lien to={contact}>{t('formationDetail.aside.contact')}</Lien>
          </Button>
        )}
      </Carte>
      {/* Aperçu de sa propre page : pas de carte sur soi-même ni de liste de ses autres formations (le fil d'Ariane ramène à sa fiche). */}
      {!apercu && (
        <Carte className="p-4">
          <TitreCarte className="text-base">{t('formation.aPropos')}</TitreCarte>
          <EtablissementDeFormation e={e} infos={infos} taille="md" />
          <Button asChild variant="secondary" size="md">
            <Lien to={fiche}>{t('formation.voirFiche')}</Lien>
          </Button>
        </Carte>
      )}
      {!apercu && autres.length > 0 && (
        <Carte className="gap-0 p-4">
          <TitreCarte className="pb-1.5 text-base">{estCoursDeLangue(f) ? t('formationDetail.cours.autres') : t('formation.autres')}</TitreCarte>
          {autres.map((a) => (
            <Lien key={a.id} to={ROUTES.training(a.id)} className="group flex items-center gap-3 border-t border-border py-2.5 text-foreground no-underline first-of-type:border-t">
              {/* Un cours : ses niveaux (« A1 → B2 ») plutôt que son attestation, trop longue pour la colonne. */}
              <Badge variant="blue">{estCoursDeLangue(a) ? niveauxDuCours(a) : a.diplome}</Badge>
              <b className="flex-1 text-sm group-hover:text-primary group-hover:underline">{a.nom}</b>
            </Lien>
          ))}
        </Carte>
      )}
    </>
  )
}

/** Les faits de l'en-tête : Durée, Niveau requis, Rentrée (si connue), Domaine. */
export function FaitsFormation({ f }: { f: Formation }) {
  const { t } = useTranslation('schools')
  // Un cours de langue : la langue, les niveaux CECRL, la durée (et le volume horaire), le début.
  if (estCoursDeLangue(f))
    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
        <Fait icone={<Languages />} libelle={t('formationDetail.cours.langue')} valeur={f.filiere} />
        <Fait icone={<GraduationCap />} libelle={t('formationDetail.cours.niveaux')} valeur={niveauxDuCours(f)} />
        <Fait icone={<Clock />} libelle={t('formationDetail.details.duree')} valeur={f.volumeHoraire ? t('formationDetail.cours.dureeHeures', { duree: t('shared.months', { count: f.dureeMois }), heures: num(f.volumeHoraire) }) : t('shared.months', { count: f.dureeMois })} />
        {f.rentree && <Fait icone={<CalendarDays />} libelle={t('formationDetail.cours.debut')} valeur={demoDate(f.rentree)} />}
      </div>
    )
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
      <Fait icone={<Clock />} libelle={t('formationDetail.details.duree')} valeur={t('shared.months', { count: f.dureeMois })} />
      <Fait icone={<GraduationCap />} libelle={t('formationDetail.admission.niveau')} valeur={f.niveau} />
      {f.rentree && <Fait icone={<CalendarDays />} libelle={t('ecoleProfil.informations.rentree')} valeur={demoDate(f.rentree)} />}
      <Fait icone={<Layers />} libelle={t('formation.domaine')} valeur={f.domaine ?? f.filiere} />
    </div>
  )
}
