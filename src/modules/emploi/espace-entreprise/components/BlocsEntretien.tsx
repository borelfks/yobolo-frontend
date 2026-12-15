import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarDays, Clock, MapPin, MonitorPlay, NotebookPen } from 'lucide-react'
import { useCollection } from '@/data'
import { useCandidatureVerifiee } from '@/data/hooks'
import { BadgeCandidature, BadgeVerifie } from '@/shared/blocs/BadgesEmploi'
import { Portrait } from '@/shared/blocs/Rangees'
import type { Candidature, Entretien } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'

/** Le candidat en tête des pages d'un entretien : sa photo, son nom, l'offre, l'état de sa candidature, « Profil vérifié ». */
export function EnTeteCandidat({ c, offre }: { c: Candidature; offre?: string }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens' })
  const compte = useCollection('comptes').find((x) => x.id === c.compteId)
  const verifiee = useCandidatureVerifiee()
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Portrait src={compte?.avatar || undefined} civilite={compte?.civilite} taille="grande" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <b className="text-lg text-foreground">{c.nom}</b>
        {offre && <span className="text-sm [overflow-wrap:anywhere] text-muted-foreground">{t('candidaturePour', { offre })}</span>}
        <span className="flex flex-wrap gap-1.5">
          <BadgeCandidature statut={c.statut} />
          {verifiee(c) && <BadgeVerifie />}
        </span>
      </div>
    </div>
  )
}

/** Une ligne d'information : son icône, son nom, sa valeur. */
function Ligne({ icone, nom, children }: { icone: ReactNode; nom: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 border-t border-border py-3 text-sm first:border-t-0 [&>svg]:mt-0.5 [&>svg]:size-[18px] [&>svg]:shrink-0 [&>svg]:text-primary">
      {icone}
      <span className="w-24 shrink-0 text-muted-foreground">{nom}</span>
      <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere] whitespace-pre-line text-foreground">{children}</span>
    </div>
  )
}

/** Les détails d'un entretien : format, date, heure, adresse (présentiel), note. */
export function FaitsEntretien({ e }: { e: Entretien }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens' })
  const { t: tc } = useTranslation()
  return (
    <div className="flex flex-col">
      <Ligne icone={e.format === 'enLigne' ? <MonitorPlay aria-hidden /> : <MapPin aria-hidden />} nom={t('faits.format')}>
        {tc(`emploi.entretiens.formats.${e.format}`)}
      </Ligne>
      <Ligne icone={<CalendarDays aria-hidden />} nom={t('faits.date')}>
        {formaterDate(e.quand, 'longue')}
      </Ligne>
      <Ligne icone={<Clock aria-hidden />} nom={t('faits.heure')}>
        {formaterDate(e.quand, 'heure')}
      </Ligne>
      {e.format === 'presentiel' && e.adresse && (
        <Ligne icone={<MapPin aria-hidden />} nom={t('faits.adresse')}>
          {e.adresse}
        </Ligne>
      )}
      {e.note && (
        <Ligne icone={<NotebookPen aria-hidden />} nom={t('faits.note')}>
          {e.note}
        </Ligne>
      )}
    </div>
  )
}
