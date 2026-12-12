import { useTranslation } from 'react-i18next'
import { BriefcaseBusiness, CalendarCheck, CircleCheck, Circle, Layers, MapPin, Pencil, Star, Users } from 'lucide-react'
import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'
import { PhotoConsultant } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { useIndicateurs } from '@/modules/consultation/consultants/hooks/useIndicateurs'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { useCompletude } from '@/modules/consultation/espace-consultant/hooks/useCompletude'
import { Etoiles } from '@/modules/ecole/avis/components/BlocsAvis'
import { BadgeConsultant } from '@/shared/blocs/BadgesConsultation'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Progress } from '@/shared/shadcn/progress'
import type { Expert } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { MODES_INTERVENTION, statutConsultant, type AnneesExperience } from '@/shared/utils/consultation'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'

/** La note moyenne des avis visibles d'un consultant, arrondie au dixième (0 sans avis). */
const moyenne = (notes: number[]) => (notes.length ? Math.round((notes.reduce((n, x) => n + x, 0) / notes.length) * 10) / 10 : 0)

/**
 * Le bandeau de « Mon profil » (image du client) : photo, nom, vérification,
 * titre, expérience et ville ; note, consultations réalisées et taux de
 * satisfaction (calculés) ; « Disponible pour » (ses modes d'intervention et
 * ses formations) et « Modifier le profil ».
 */
export function BandeauProfil({ moi }: { moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.bandeau' })
  const { t: tc } = useTranslation()
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === moi.id)
  const ind = useIndicateurs(moi.id)
  const note = moyenne(avis.map((a) => a.note))
  const pour = [
    ...MODES_INTERVENTION.filter((m) => (moi.modes ?? []).includes(m)).map((m) => t(`pour.${m}`)),
    ...((moi.prestations ?? []).includes('formation') ? [t('pour.formations')] : []),
  ]
  return (
    <div className="mt-1 flex flex-col gap-4 rounded-lg bg-foreground p-4 text-card sm:p-5 lg:flex-row lg:items-center lg:gap-6">
      <div className="flex min-w-0 flex-1 gap-4">
        <PhotoConsultant src={moi.photo || undefined} nom={moi.nom} className="size-20 text-2xl sm:size-24" />
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="flex flex-wrap items-center gap-2">
            <b className="text-titre-sm leading-tight font-extrabold break-words">{moi.nom}</b>
            <BadgeConsultant statut={statutConsultant(moi)} />
          </span>
          {moi.titre && <span className="text-sm break-words opacity-90">{moi.titre}</span>}
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-meta opacity-90">
            {moi.experience && (
              <span className="flex items-center gap-1.5">
                <BriefcaseBusiness className="size-4" aria-hidden />
                {tc(`consultation.experiences.${moi.experience as AnneesExperience}`)}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden />
              {moi.ville}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-meta">
            <span className="flex items-center gap-1.5">
              <Star className="size-4 fill-warning text-warning" aria-hidden />
              {avis.length ? t('note', { note: num(note), count: avis.length }) : t('sansAvis')}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="size-4" aria-hidden />
              {t('realisees', { count: ind.realisees })}
            </span>
            {ind.satisfaits !== undefined && (
              <span className="flex items-center gap-1.5">
                <CircleCheck className="size-4" aria-hidden />
                {t('satisfaction', { pct: num(ind.satisfaits) })}
              </span>
            )}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 border-card/20 max-lg:border-t max-lg:pt-3 lg:w-80 lg:border-l lg:pl-6">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <b className="text-sm whitespace-nowrap">{t('disponiblePour')}</b>
          <Button asChild size="sm" variant="secondary">
            <Lien to={ROUTES.espaceConsultant.profil('informations')}>
              <Pencil aria-hidden /> {t('modifier')}
            </Lien>
          </Button>
        </span>
        <ul className="flex flex-col gap-1">
          {pour.map((p) => (
            <li key={p} className="flex items-center gap-2 text-sm">
              <CircleCheck className="size-4 shrink-0 fill-success text-foreground" aria-hidden />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/**
 * « Mon profil › Aperçu » (image du client), en trois colonnes : à propos,
 * domaines d'expertise et chiffres clés ; services phares et expérience
 * professionnelle ; vérification et crédibilité, avis clients.
 */
export function ApercuProfil({ moi }: { moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.apercu' })
  const { prix, type } = useTextesService()
  const domaines = useCollection('domainesExpertise').filter((d) => moi.domaines.includes(d.id))
  const services = useVisibles('servicesConsultant').filter((s) => s.expertId === moi.id && s.actif)
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === moi.id && r.statut !== 'annule')
  const experiences = useCollection('experiencesConsultant')
    .filter((e) => e.expertId === moi.id)
    .toSorted((a, b) => b.debut.localeCompare(a.debut))
  const documents = useCollection('documentsConsultant').filter((d) => d.expertId === moi.id && d.statut === 'Validée')
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === moi.id)
  const ind = useIndicateurs(moi.id)
  const { pct } = useCompletude(moi)
  const note = moyenne(avis.map((a) => a.note))
  const valide = statutConsultant(moi) === 'Validé'
  // Les services phares : les plus réservés d'abord.
  const reservations = (id: string) => rendezVous.filter((r) => r.serviceId === id).length
  const phares = services.toSorted((a, b) => reservations(b.id) - reservations(a.id)).slice(0, 3)
  const verifications = [
    { cle: 'identite', ok: valide },
    { cle: 'diplomes', ok: valide && (moi.diplomes ?? []).length > 0 },
    { cle: 'certifications', ok: documents.length > 0 },
    { cle: 'experience', ok: valide && (!!moi.attestationFichierId || experiences.length > 0) },
  ] as const
  const annee = (mois?: string) => (mois ? mois.slice(0, 4) : t('aujourdhui'))
  const lien = (to: string, texte: string) => (
    <Button asChild variant="link" size="sm" className="px-0">
      <Lien to={to}>{texte}</Lien>
    </Button>
  )

  return (
    <div className="grid gap-2 lg:grid-cols-3 lg:items-start lg:gap-3">
      <div className="flex min-w-0 flex-col gap-2 lg:gap-3">
        <CartePro titre={t('apropos')} action={lien(ROUTES.espaceConsultant.profil('informations'), t('modifier'))}>
          <p className="text-sm break-words whitespace-pre-line text-foreground-soft">{moi.apropos || t('aproposVide')}</p>
        </CartePro>
        <CartePro titre={t('domaines', { count: domaines.length })}>
          <ul className="flex flex-wrap gap-1.5">
            {domaines.map((d) => (
              <li key={d.id}>
                <Badge variant="blue">{d.nom}</Badge>
              </li>
            ))}
          </ul>
        </CartePro>
        <CartePro titre={t('chiffres.titre')}>
          <div className="grid grid-cols-3 gap-2">
            {[
              { icone: Users, valeur: num(ind.realisees), nom: t('chiffres.consultations') },
              { icone: Layers, valeur: num(services.length), nom: t('chiffres.services') },
              { icone: Star, valeur: avis.length ? `${num(note)}/5` : '—', nom: t('chiffres.satisfaction') },
            ].map((c) => (
              <div key={c.nom} className="flex flex-col items-center gap-0.5 rounded-md border border-border p-2.5 text-center">
                <c.icone className="size-5 text-primary" aria-hidden />
                <b className="text-lg font-extrabold text-foreground">{c.valeur}</b>
                <span className="text-xs text-muted-foreground">{c.nom}</span>
              </div>
            ))}
          </div>
        </CartePro>
      </div>

      <div className="flex min-w-0 flex-col gap-2 lg:gap-3">
        <CartePro titre={t('services')} action={lien(ROUTES.espaceConsultant.services, t('voirTous'))}>
          {phares.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('servicesVide')}</p>
          ) : (
            <ul>
              {phares.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 border-t border-border py-2.5 first:border-t-0">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <b className="text-sm break-words text-foreground">{s.titre}</b>
                    <span className="text-xs text-muted-foreground">{type(s)}</span>
                  </span>
                  <Badge variant="green" className="h-auto max-w-[45%] shrink-0 py-1 text-right whitespace-normal">
                    {prix(s)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CartePro>
        <CartePro titre={t('experience')} action={lien(ROUTES.espaceConsultant.profil('experiences'), t('voirDetail'))}>
          {experiences.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('experienceVide')}</p>
          ) : (
            <ol className="flex flex-col">
              {experiences.slice(0, 3).map((e) => (
                <li key={e.id} className="relative flex items-start justify-between gap-3 border-l-2 border-primary/30 py-2 pl-4 first:pt-0 last:pb-0">
                  <span className="absolute top-3 -left-[5px] size-2 rounded-full bg-primary first:top-1" aria-hidden />
                  <span className="flex min-w-0 flex-col">
                    <b className="text-sm break-words text-foreground">{e.poste}</b>
                    <span className="text-xs break-words text-muted-foreground">{e.organisation}</span>
                  </span>
                  <Badge variant="gray" className="shrink-0">
                    {annee(e.debut)} – {annee(e.fin)}
                  </Badge>
                </li>
              ))}
            </ol>
          )}
        </CartePro>
      </div>

      <div className="flex min-w-0 flex-col gap-2 lg:gap-3">
        <CartePro titre={t('verification.titre')}>
          <div className="flex items-start justify-between gap-3">
            <ul className="flex flex-col gap-1.5">
              {verifications.map((v) => (
                <li key={v.cle} className="flex items-center gap-2 text-sm text-foreground-soft">
                  {v.ok ? <CircleCheck className="size-4 shrink-0 fill-success text-card" aria-hidden /> : <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                  {t(`verification.${v.cle}`)}
                </li>
              ))}
            </ul>
            <span className="flex shrink-0 flex-col items-center gap-0.5 rounded-md bg-success-soft px-2.5 py-2 text-center">
              <CalendarCheck className="size-5 text-success" aria-hidden />
              <b className="text-xs text-success">{pct === 100 ? t('verification.complet') : t('verification.completude')}</b>
              <span className="text-xs font-bold text-success">{num(pct)} %</span>
            </span>
          </div>
        </CartePro>
        <CartePro titre={t('avis.titre', { count: avis.length })} action={avis.length > 0 ? lien(ROUTES.espaceConsultant.avis, t('avis.voir')) : undefined}>
          {avis.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('avis.vide')}</p>
          ) : (
            <div className="flex items-center gap-4">
              <span className="flex shrink-0 flex-col items-center gap-1">
                <b className="text-titre-sm font-extrabold text-foreground">{num(note)}/5</b>
                <Etoiles note={note} />
              </span>
              <ul className="flex min-w-0 flex-1 flex-col gap-1">
                {[5, 4, 3].map((e) => {
                  const part = Math.round((avis.filter((a) => a.note === e).length / avis.length) * 100)
                  return (
                    <li key={e} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="w-3 shrink-0">{e}</span>
                      <Progress value={part} className="h-1.5" aria-label={t('avis.etoiles', { count: e })} />
                      <span className="w-9 shrink-0 text-right">{num(part)} %</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </CartePro>
      </div>
    </div>
  )
}
