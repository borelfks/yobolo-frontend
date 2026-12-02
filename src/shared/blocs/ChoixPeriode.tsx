import { useTranslation } from 'react-i18next'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { PERIODES, type Periode } from '@/shared/utils/periodes'

/** « Période : 7 jours · 30 jours · 6 mois · 12 mois » (vue d'ensemble, statistiques) : des puces, la choisie en vert. */
export function ChoixPeriode({ valeur, onChange }: { valeur: Periode; onChange: (p: Periode) => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 md:px-1">
      <span className="text-meta font-bold text-muted-foreground">{t('periode.libelle')}</span>
      <ToggleGroup
        type="single"
        variant="outline"
        value={valeur}
        onValueChange={(v) => v && onChange(v as Periode)}
        aria-label={t('periode.aria')}
        className="flex-wrap"
      >
        {PERIODES.map((p) => (
          <ToggleGroupItem key={p} value={p}>
            {t(`periode.${p}`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
