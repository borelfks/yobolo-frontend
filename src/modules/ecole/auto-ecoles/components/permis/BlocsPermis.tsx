import { useTranslation } from 'react-i18next'
import { BookOpenText, CalendarDays, CarFront, ChevronRight, ClipboardCheck, Clock, FileText, GraduationCap, Hourglass, Info, MapPin, Phone, ShieldCheck, UserRound, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import type { AutoEcole } from '@/shared/types'
import { LigneInfo } from '@/modules/ecole/etablissements/components/fiche/OngletsEtablissement'
import { IconeWhatsApp } from '@/shared/blocs/LogoMarque'
import { lienTelephone, lienWhatsApp } from '@/shared/utils/liens'
import { usePermisCatalogue, useSessions } from '@/data/hooks'
import { Badge } from '@/shared/shadcn/badge'
import type { PermisCode } from '@/shared/types'
import { fcfa } from '@/shared/utils/format'
import { Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { ListeCoches } from '@/modules/ecole/auto-ecoles/components/fiche/AsideAutoEcole'
import { parDate, sessionDays, sessionDuration, sessionHours } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'
import { demoDate } from '@/shared/utils/dates'

/*
 * Les rubriques de la page d'un permis (Aperçu, Programme, Conditions,
 * Tarifs, Planning), sur le gabarit des fiches. Les textes du permis sont
 * dans la traduction, sous « licence.content.<code> ».
 */

/** « Présentation » : le texte du permis et la photo du véhicule. */
export function PresentationPermis({ code }: { code: PermisCode }) {
  const { t } = useTranslation('driving-schools')
  const catalogue = usePermisCatalogue()
  return (
    <Carte className="sm:flex-row sm:items-center sm:gap-5">
      <div className="flex flex-1 flex-col gap-2">
        <TitreCarte className="flex items-center gap-2">
          <Info className="size-5 shrink-0 text-primary" aria-hidden />
          {t(`licence.content.${code}.presentationTitle`)}
        </TitreCarte>
        <p className="text-sm leading-relaxed text-foreground-soft">{t(`licence.content.${code}.presentation`)}</p>
      </div>
      <img src={catalogue[code].image} alt={t(`permis.${code}.vehicle`)} className="h-[140px] w-full rounded-md object-cover sm:w-[260px]" />
    </Carte>
  )
}

const ETAPES = [
  { cle: 'code', icone: BookOpenText },
  { cle: 'driving', icone: CarFront },
  { cle: 'safety', icone: ShieldCheck },
  { cle: 'exam', icone: ClipboardCheck },
] as const

/** « Programme de formation » (maquette) : les quatre étapes, du code à l'examen, reliées par des flèches ; l'une sous l'autre sur téléphone. */
export function ProgrammePermis({ code }: { code: PermisCode }) {
  const { t } = useTranslation('driving-schools')
  const textes = t(`licence.content.${code}.programme`, { returnObjects: true })
  return (
    <Carte className="@container">
      <TitreCarte className="flex items-center gap-2">
        <GraduationCap className="size-5 shrink-0 text-primary" aria-hidden />
        {t('licence.programmeTitle')}
      </TitreCarte>
      <ol className="grid grid-cols-1 gap-y-6 @[34rem]:grid-cols-4 @[34rem]:gap-x-6">
        {ETAPES.map(({ cle, icone: Icone }, i) => (
          <li key={cle} className="relative min-w-0">
            <div className="flex h-full flex-col items-center gap-1.5 rounded-md bg-primary-wash px-2 py-3.5 text-center">
              <Icone className="size-7 text-primary" aria-hidden />
              <b className="text-sm leading-tight text-foreground">{t(`licence.steps.${cle}`)}</b>
              <span className="text-meta leading-snug text-muted-foreground">{textes[i]}</span>
            </div>
            {i < ETAPES.length - 1 && (
              <ChevronRight
                className="absolute -bottom-[22px] left-1/2 size-5 -translate-x-1/2 rotate-90 text-primary @[34rem]:top-1/2 @[34rem]:-right-[21px] @[34rem]:bottom-auto @[34rem]:left-auto @[34rem]:size-4 @[34rem]:translate-x-0 @[34rem]:-translate-y-1/2 @[34rem]:rotate-0"
                aria-hidden
              />
            )}
          </li>
        ))}
      </ol>
    </Carte>
  )
}

/** « Conditions d'admission » et « Pièces à fournir », côte à côte sur ordinateur. */
export function ConditionsPermis({ code }: { code: PermisCode }) {
  const { t } = useTranslation('driving-schools')
  return (
    <div className="flex flex-col gap-2 sm:grid sm:grid-cols-2 sm:gap-3">
      <Carte>
        <TitreCarte className="flex items-center gap-2">
          <Users className="size-5 shrink-0 text-primary" aria-hidden />
          {t('licence.admission')}
        </TitreCarte>
        <ListeCoches elements={t(`licence.content.${code}.conditions`, { returnObjects: true })} />
      </Carte>
      <Carte>
        <TitreCarte className="flex items-center gap-2">
          <FileText className="size-5 shrink-0 text-primary" aria-hidden />
          {t('licence.documents')}
        </TitreCarte>
        <ListeCoches elements={t(`licence.content.${code}.documents`, { returnObjects: true })} />
      </Carte>
    </div>
  )
}

/** « Tarif de la formation » : le prix de l'auto-école, la durée et ce que comprend son tarif (saisi dans Permis & tarifs). */
export function TarifPermis({ code, prix, inclus }: { code: PermisCode; prix?: number; inclus: string[] }) {
  const { t } = useTranslation('driving-schools')
  return (
    <Carte>
      <TitreCarte>{t('licence.priceTitle')}</TitreCarte>
      <b className="text-3xl leading-none font-extrabold text-primary">{prix ? fcfa(prix) : t('profile.prices.surDemande')}</b>
      <p className="text-sm text-muted-foreground">{t('licence.fullTraining', { duration: t(`permis.${code}.duration`) })}</p>
      {inclus.length > 0 && <ListeCoches elements={inclus} />}
    </Carte>
  )
}

/** « Prochaines sessions » du permis chez cette auto-école : date, horaires, durée, places. */
export function PlanningPermis({ code, autoEcoleId }: { code: PermisCode; autoEcoleId: string }) {
  const { t } = useTranslation('driving-schools')
  const sessions = parDate(useSessions(autoEcoleId).filter((s) => s.permis === code))
  return (
    <Carte>
      <TitreCarte>{t('licence.nextSessions', { code })}</TitreCarte>
      {sessions.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">{t('licence.noSession')}</p>
      ) : (
        <ul className="flex flex-col">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-border py-3 text-sm first:border-t-0">
              <span className="flex flex-col gap-0.5">
                <b className="text-foreground">{t('licence.startsOn', { date: demoDate(s.debut) })}</b>
                <span className="text-muted-foreground">
                  {sessionDays(t, s.horaires[0] ?? '')} · {sessionHours(t, s.horaires[1] ?? '')} · {sessionDuration(t, s.duree)}
                </span>
              </span>
              <Badge variant="green">{t('common.places', { count: s.places })}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Carte>
  )
}

/** La carte de prix de la colonne de droite (maquette) : le prix et ce que comprend le tarif de l'auto-école. */
export function PrixPermis({ code, prix, inclus }: { code: PermisCode; prix?: number; inclus: string[] }) {
  const { t } = useTranslation('driving-schools')
  return (
    <Carte className="gap-2.5 p-4">
      <TitreCarte className="text-base">{t('licence.priceTitle')}</TitreCarte>
      <b className="text-2xl font-extrabold text-primary">{prix ? fcfa(prix) : t('profile.prices.surDemande')}</b>
      <span className="text-meta text-muted-foreground">{t('licence.fullTraining', { duration: t(`permis.${code}.duration`) })}</span>
      {inclus.length > 0 && <ListeCoches elements={inclus} />}
    </Carte>
  )
}

/** « Informations pratiques » (maquette) : durée moyenne, âge minimum, horaires, lieu de formation, puis le téléphone et le WhatsApp de l'auto-école si elle les montre. */
export function InfosPratiquesPermis({ code, a, ageMin, contacts }: { code: PermisCode; a: AutoEcole; ageMin: number; contacts: boolean }) {
  const { t } = useTranslation('driving-schools')
  const lignes: { cle: string; icone: typeof Clock; valeur: ReactNode }[] = [
    { cle: t('licence.pratique.duree'), icone: Hourglass, valeur: t(`permis.${code}.duration`) },
    { cle: t('licence.pratique.age'), icone: UserRound, valeur: t('licence.ageMin', { age: ageMin }) },
    ...(a.horaires ? [{ cle: t('licence.pratique.horaires'), icone: Clock, valeur: a.horaires }] : []),
    { cle: t('licence.pratique.lieu'), icone: MapPin, valeur: `${a.ville} – ${a.quartier}` },
    ...(contacts ? [{ cle: t('licence.pratique.contact'), icone: Phone, valeur: <a href={lienTelephone(a.telephone)} className="text-foreground no-underline hover:text-primary hover:underline">{a.telephone}</a> }] : []),
  ]
  return (
    <Carte className="gap-0 p-4">
      <TitreCarte className="flex items-center gap-2 pb-2 text-base">
        <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden />
        {t('licence.pratique.titre')}
      </TitreCarte>
      <dl>
        {lignes.map((l) => (
          <LigneInfo key={l.cle} icone={l.icone} cle={l.cle} valeur={l.valeur} />
        ))}
        {contacts && a.whatsapp !== false && (
          <LigneInfo
            icone={IconeWhatsApp}
            cle={t('licence.pratique.whatsapp')}
            valeur={
              <a href={lienWhatsApp(a.telephone)} target="_blank" rel="noreferrer" className="text-foreground no-underline hover:text-primary hover:underline">
                {a.telephone}
              </a>
            }
          />
        )}
      </dl>
    </Carte>
  )
}
