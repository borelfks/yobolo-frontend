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
 * session », un seul code) : **une journée** (sa date) ou **plusieurs jours**
 * (du … au …), les heures (de … à …, chaque jour), le mode s'il y en a
 * deux (sinon celui de la formation), le mode et le lieu, les places et le prix d'une place (0 :
 * session gratuite) ; sous les dates, le résumé (« Du 20 déc. au 21 déc.
 * 2026 (2 jours) · 09:00 – 16:00, chaque jour »).
 */
export function ChampsSession({ id, v, onChange, erreurs, modes, dureeFormation }: {
  id: string
  v: SaisieSession
  onChange: (v: SaisieSession) => void
  erreurs: ErreursSession
  /** Les modes que la formation propose (en ligne, en présentiel) : un seul, il n'y a rien à choisir. */
  modes: ModeSession[]
  /** La durée de la formation : le dernier jour se propose d'après elle. */
  dureeFormation?: number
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
      <Champ id={`${id}-jours`} label={t('duree')} requis>
        <RadioGroup id={`${id}-jours`} value={v.plusieursJours ? 'plusieurs' : 'un'} onValueChange={(x) => changer({ plusieursJours: x === 'plusieurs', au: x === 'plusieurs' && v.du && (!v.au || v.au <= v.du) ? auParDefaut(v.du, Math.max(dureeFormation ?? 0, 840)) : v.au })} className="grid grid-cols-2 gap-2.5">
          <RadioGroupOption value="un" className="h-11 text-sm">
            {t('uneJournee')}
          </RadioGroupOption>
          <RadioGroupOption value="plusieurs" className="h-11 text-sm">
            {t('plusieursJours')}
          </RadioGroupOption>
        </RadioGroup>
      </Champ>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ id={`${id}-du`} label={v.plusieursJours ? t('du') : t('date')} requis erreur={message('du')} className={v.plusieursJours ? undefined : 'sm:col-span-2'}>
          <ChampTexte id={`${id}-du`} type="date" min={aujourdhui} value={v.du} aria-invalid={!!erreurs.du || undefined} onChange={(e) => changer({ du: e.target.value, au: v.plusieursJours && (!v.au || v.au <= e.target.value) ? auParDefaut(e.target.value, Math.max(dureeFormation ?? 0, 840)) : v.au })} />
        </Champ>
        {v.plusieursJours && (
          <Champ id={`${id}-au`} label={t('au')} requis erreur={message('au')}>
            <ChampTexte id={`${id}-au`} type="date" min={v.du || aujourdhui} value={v.au} aria-invalid={!!erreurs.au || undefined} onChange={(e) => changer({ au: e.target.value })} />
          </Champ>
        )}
        <Champ id={`${id}-debut`} label={t('heureDebut')} requis erreur={message('debut')}>
          <ChampTexte id={`${id}-debut`} type="time" step={300} value={v.debut} aria-invalid={!!erreurs.debut || undefined} onChange={(e) => changer({ debut: e.target.value })} />
        </Champ>
        <Champ id={`${id}-fin`} label={t('heureFin')} requis aide={erreurs.fin || !v.plusieursJours ? undefined : t('heuresAide')} erreur={message('fin')}>
          <ChampTexte id={`${id}-fin`} type="time" step={300} value={v.fin} aria-invalid={!!erreurs.fin || undefined} onChange={(e) => changer({ fin: e.target.value })} />
        </Champ>
      </div>
      {dates && (
        <p className="flex items-start gap-2 rounded-md bg-primary-wash px-3 py-2 text-meta font-semibold text-foreground">
          <CalendarDays aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          {date(dates)} · {horaires(dates)}
        </p>
      )}
      {modes.length > 1 && (
        <Champ id={`${id}-mode`} label={t('mode')} requis>
          <RadioGroup id={`${id}-mode`} value={v.mode} onValueChange={(m) => changer({ mode: m as ModeSession })} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {modes.map((m) => (
              <RadioGroupOption key={m} value={m} className="h-11 text-sm">
                {tc(`consultation.modes.${m}`)}
              </RadioGroupOption>
            ))}
          </RadioGroup>
        </Champ>
      )}
      {v.mode === 'presentiel' && (
        <Champ id={`${id}-adresse`} label={t('adresse')} requis erreur={message('adresse')}>
          <ChampTexte id={`${id}-adresse`} maxLength={140} placeholder={t('adresseExemple')} value={v.adresse} aria-invalid={!!erreurs.adresse || undefined} onChange={(e) => changer({ adresse: e.target.value })} />
        </Champ>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ id={`${id}-places`} label={t('places')} requis erreur={message('places')}>
          <ChampTexte id={`${id}-places`} type="number" inputMode="numeric" min={1} value={v.places} aria-invalid={!!erreurs.places || undefined} onChange={(e) => changer({ places: e.target.value })} />
        </Champ>
        <Champ id={`${id}-prix`} label={t('prix')} aide={erreurs.prix ? undefined : t('prixAide')} requis erreur={message('prix')}>
          <ChampTexte id={`${id}-prix`} type="number" inputMode="numeric" min={0} step={500} placeholder={t('prixExemple')} value={v.prix} aria-invalid={!!erreurs.prix || undefined} onChange={(e) => changer({ prix: e.target.value })} />
        </Champ>
      </div>
    </div>
  )
}
