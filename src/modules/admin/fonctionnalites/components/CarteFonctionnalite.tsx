import { BriefcaseBusiness, Building2, CalendarDays, FileCheck2, Sparkles, Users, Wrench, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CarteSection } from '@/shared/blocs/Cartes'
import { Pastille, type TonPastille } from '@/shared/blocs/Rangees'
import { Switch } from '@/shared/shadcn/switch'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { Fonctionnalite } from '@/modules/admin/types'

export type EtatFonctionnalite = Fonctionnalite['etat']
const ETATS: EtatFonctionnalite[] = ['prep', 'test', 'ouvert']

/** L'icône de chaque fonctionnalité (configuration ; une nouvelle fonctionnalité prend l'étincelle). */
const ICONES: Record<string, LucideIcon> = {
  consultation: CalendarDays,
  emploi: BriefcaseBusiness,
  metiers: Wrench,
  consultants: Users,
  entreprises: Building2,
  preinscription: FileCheck2,
}
const TONS: Record<EtatFonctionnalite, TonPastille> = { ouvert: 'vert', test: 'ambre', prep: 'gris' }

/**
 * Une carte de « Fonctionnalités à venir » : pastille, nom, texte,
 * interrupteur (activée = en test ou ouverte), choix de l'état (En
 * préparation · En test · Ouvert, le choisi en bleu nuit) et dernière
 * modification.
 */
export function CarteFonctionnalite({ fonctionnalite: f, onChange, enCours }: { fonctionnalite: Fonctionnalite; onChange: (etat: EtatFonctionnalite) => void; enCours: boolean }) {
  const { t } = useTranslation('admin-fonctionnalites')
  return (
    <CarteSection label={f.nom}>
      <div className="flex items-start gap-3">
        <Pastille icone={ICONES[f.id] ?? Sparkles} ton={TONS[f.etat]} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <b className="text-intro">{f.nom}</b>
          <span className="text-sm text-foreground-soft">{f.texte}</span>
        </span>
        <Switch checked={f.etat !== 'prep'} disabled={enCours} onCheckedChange={(on) => onChange(on ? 'test' : 'prep')} aria-label={t('activer', { nom: f.nom })} />
      </div>
      <ToggleGroup
        type="single"
        variant="outline"
        size="lg"
        value={f.etat}
        disabled={enCours}
        onValueChange={(v) => v && v !== f.etat && onChange(v as EtatFonctionnalite)}
        aria-label={t('etatDe', { nom: f.nom })}
        className="flex-wrap"
      >
        {ETATS.map((e) => (
          <ToggleGroupItem key={e} value={e} className="font-semibold data-[state=on]:border-foreground data-[state=on]:bg-foreground">
            {t(`etats.${e}`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <span className="border-t border-border pt-2.5 text-xs font-medium text-muted-foreground">{t('maj', { quand: f.misAJour })}</span>
    </CarteSection>
  )
}
