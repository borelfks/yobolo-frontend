import { useTranslation } from 'react-i18next'
import { BadgeCheck } from 'lucide-react'
import type { ConsultantResume } from '@/data/hooks'
import { PhotoConsultant } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { NoteCourte } from '@/modules/ecole/etablissements/components/Bases'
import { Carte, Fait, TitreCarte } from '@/shared/blocs/Fiche'
import type { ModeIntervention, ServiceConsultant } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { montantDe, reservable } from '@/shared/utils/reservations'

/** La colonne de « Réserver » et de « Demander une consultation » : le consultant (vérifié), puis ce qui est déjà choisi. */
export function RecapReservation({ c, service, quand, mode, titre }: { c: ConsultantResume; service?: ServiceConsultant; quand?: string; mode?: ModeIntervention; titre?: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'recap' })
  const { t: tc } = useTranslation()
  const textes = useTextesService()
  return (
    <>
      <Carte className="gap-3 p-4">
        <div className="flex items-center gap-3">
          <PhotoConsultant src={c.photo || undefined} nom={c.nom} className="size-14 text-base" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <b className="flex items-center gap-1 text-base break-words">
              {c.nom}
              <BadgeCheck role="img" aria-label={t('verifie')} className="size-4 shrink-0 text-primary" />
            </b>
            {c.titre && <span className="text-meta break-words text-muted-foreground">{c.titre}</span>}
            <NoteCourte note={c.note} nbAvis={c.nbAvis} />
          </div>
        </div>
      </Carte>
      <Carte className="gap-2 p-4">
        <TitreCarte className="text-base">{titre ?? t('titre')}</TitreCarte>
        {service ? (
          <>
            <Fait libelle={t('service')} valeur={service.titre} />
            <Fait libelle={t('duree')} valeur={textes.dureeDe(service)} />
            <Fait libelle={t('prix')} valeur={textes.prix(service)} />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t('rien')}</p>
        )}
        {quand && <Fait libelle={t('quand')} valeur={`${formaterDate(quand, 'longue')}, ${formaterDate(quand, 'heure')}`} />}
        {mode && <Fait libelle={t('mode')} valeur={tc(`consultation.modes.${mode}`)} />}
        {quand && service && reservable(service) && <Fait libelle={t('total')} valeur={fcfa(montantDe(service))} />}
      </Carte>
    </>
  )
}
