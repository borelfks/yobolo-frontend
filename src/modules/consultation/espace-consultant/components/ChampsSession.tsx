import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarDays } from 'lucide-react'
import { useDatesSession } from '@/modules/consultation/consultants/hooks/useTextesSession'
import { auParDefaut, datesLisibles, type ErreursSession, type ModeSession, type SaisieSession } from '@/modules/consultation/espace-consultant/espaceSessions'
import { Champ, ChampTexte } from '@/shared/blocs/Formulaire'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { jourISO } from '@/shared/utils/dates'

/**
 * Les champs d'une session (formulaire d'une formation et « Publier une
 * session », un seul code) : **Dates** (du … au …), **Horaires** (de … à …,
 * chaque jour), le mode et le lieu, les places et le prix d'une place (caché
 * pour une formation gratuite) ; dessous, le résumé (« Du 20 déc. au 21 déc.
 * 2026 (2 jours) · 09:00 – 16:00, chaque jour »).
 */
export function ChampsSession({ id, v, onChange, erreurs, modes, gratuite, dureeFormation, parDefaut }: {
  id: string
  v: SaisieSession
  onChange: (v: SaisieSession) => void
  erreurs: ErreursSession
  modes: ModeSession[]
  gratuite: boolean
  /** La durée de la formation : le dernier jour se propose d'après elle. */
  dureeFormation?: number
  /** Dans le formulaire de la formation : laissés vides, les places et le prix sont ceux de la formation. */
  parDefaut?: { places: string; prix: string }
}) {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions.fenetre' })
  const { t: tc } = useTranslation()
  const { date, horaires } = useDatesSession()
  const [aujourdhui] = useState(() => jourISO(new Date()))
  const message = (champ: keyof SaisieSession) => (erreurs[champ] ? t(`erreurs.${erreurs[champ]}`) : undefined)
  const changer = (x: Partial<SaisieSession>) => onChange({ ...v, ...x })
  const dates = datesLisibles(v)
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ id={`${id}-du`} label={t('du')} requis erreur={message('du')}>
          <ChampTexte id={`${id}-du`} type="date" min={aujourdhui} value={v.du} aria-invalid={!!erreurs.du || undefined} onChange={(e) => changer({ du: e.target.value, au: !v.au || v.au < e.target.value ? auParDefaut(e.target.value, dureeFormation) : v.au })} />
        </Champ>
        <Champ id={`${id}-au`} label={t('au')} requis aide={erreurs.au ? undefined : t('auAide')} erreur={message('au')}>
          <ChampTexte id={`${id}-au`} type="date" min={v.du || aujourdhui} value={v.au} aria-invalid={!!erreurs.au || undefined} onChange={(e) => changer({ au: e.target.value })} />
        </Champ>
        <Champ id={`${id}-debut`} label={t('heureDebut')} requis erreur={message('debut')}>
          <ChampTexte id={`${id}-debut`} type="time" step={300} value={v.debut} aria-invalid={!!erreurs.debut || undefined} onChange={(e) => changer({ debut: e.target.value })} />
        </Champ>
        <Champ id={`${id}-fin`} label={t('heureFin')} requis aide={erreurs.fin ? undefined : t('heuresAide')} erreur={message('fin')}>
          <ChampTexte id={`${id}-fin`} type="time" step={300} value={v.fin} aria-invalid={!!erreurs.fin || undefined} onChange={(e) => changer({ fin: e.target.value })} />
        </Champ>
      </div>
      {dates && (
        <p className="flex items-start gap-2 rounded-md bg-primary-wash px-3 py-2 text-meta font-semibold text-foreground">
          <CalendarDays aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          {date(dates)} · {horaires(dates)}
        </p>
      )}
      <Champ id={`${id}-mode`} label={t('mode')} requis>
        <RadioGroup id={`${id}-mode`} value={v.mode} onValueChange={(m) => changer({ mode: m as ModeSession })} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {modes.map((m) => (
            <RadioGroupOption key={m} value={m} className="h-11 text-sm">
              {tc(`consultation.modes.${m}`)}
            </RadioGroupOption>
          ))}
        </RadioGroup>
      </Champ>
      {v.mode === 'presentiel' && (
        <Champ id={`${id}-adresse`} label={t('adresse')} requis erreur={message('adresse')}>
          <ChampTexte id={`${id}-adresse`} maxLength={140} placeholder={t('adresseExemple')} value={v.adresse} aria-invalid={!!erreurs.adresse || undefined} onChange={(e) => changer({ adresse: e.target.value })} />
        </Champ>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ id={`${id}-places`} label={t('places')} requis={!parDefaut} facultatif={!!parDefaut} aide={parDefaut && !erreurs.places ? t('placesAideFormation') : undefined} erreur={message('places')}>
          <ChampTexte id={`${id}-places`} type="number" inputMode="numeric" min={1} placeholder={parDefaut?.places} value={v.places} aria-invalid={!!erreurs.places || undefined} onChange={(e) => changer({ places: e.target.value })} />
        </Champ>
        {!gratuite && (
          <Champ id={`${id}-prix`} label={t('prix')} aide={erreurs.prix ? undefined : parDefaut ? t('prixAideFormation') : t('prixAide')} requis={!parDefaut} facultatif={!!parDefaut} erreur={message('prix')}>
            <ChampTexte id={`${id}-prix`} type="number" inputMode="numeric" min={0} step={500} placeholder={parDefaut?.prix || t('prixExemple')} value={v.prix} aria-invalid={!!erreurs.prix || undefined} onChange={(e) => changer({ prix: e.target.value })} />
          </Champ>
        )}
      </div>
    </div>
  )
}
