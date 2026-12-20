import { useTranslation } from 'react-i18next'
import { Champ } from '@/shared/blocs/Formulaire'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { CleCouleurIcone, CleIconeFormation } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { apparenceIcone, CLES_COULEURS_ICONES, CLES_ICONES_FORMATIONS, COULEURS_ICONES, ICONES_FORMATIONS } from '@/shared/utils/iconesFormations'

/** Une icône choisie garde sa pastille (le choix d'une puce la mettrait en vert). */
const PASTILLE_CHOISIE: Record<CleCouleurIcone, string> = {
  bleu: 'data-[state=on]:bg-primary-tint data-[state=on]:text-primary',
  violet: 'data-[state=on]:bg-tone-violet-soft data-[state=on]:text-tone-violet',
  turquoise: 'data-[state=on]:bg-tone-teal-soft data-[state=on]:text-tone-teal',
  orange: 'data-[state=on]:bg-tone-orange-soft data-[state=on]:text-tone-orange',
  vert: 'data-[state=on]:bg-success-soft data-[state=on]:text-success',
  rose: 'data-[state=on]:bg-tone-pink-soft data-[state=on]:text-tone-pink',
  ambre: 'data-[state=on]:bg-warning-soft data-[state=on]:text-warning-strong',
  gris: 'data-[state=on]:bg-secondary data-[state=on]:text-foreground-soft',
}
/** Une couleur sur le choix : la teinte pleine, aussi quand elle est choisie ou survolée. */
const PLEINE: Record<CleCouleurIcone, string> = {
  bleu: 'bg-primary hover:bg-primary data-[state=on]:bg-primary',
  violet: 'bg-tone-violet hover:bg-tone-violet data-[state=on]:bg-tone-violet',
  turquoise: 'bg-tone-teal hover:bg-tone-teal data-[state=on]:bg-tone-teal',
  orange: 'bg-tone-orange hover:bg-tone-orange data-[state=on]:bg-tone-orange',
  vert: 'bg-success hover:bg-success data-[state=on]:bg-success',
  rose: 'bg-tone-pink hover:bg-tone-pink data-[state=on]:bg-tone-pink',
  ambre: 'bg-warning hover:bg-warning data-[state=on]:bg-warning',
  gris: 'bg-foreground-soft hover:bg-foreground-soft data-[state=on]:bg-foreground-soft',
}

/** L'icône et la couleur choisies. */
export type Apparence = { icone: CleIconeFormation; couleur: CleCouleurIcone }

/**
 * Le choix de l'icône et de sa couleur d'une filière, d'un domaine ou d'un
 * diplôme (Référentiels › Formations, Diplômes ; demande du 2026-12-20) :
 * les icônes (dans la couleur choisie), les couleurs, et l'aperçu tel que le
 * site le montre. Proposés d'avance d'après le nom.
 */
export function ChoixApparence({ valeur, nom, aide, onChange }: { valeur: Apparence; nom: string; aide: string; onChange: (v: Apparence) => void }) {
  const { t } = useTranslation('admin-referentiels', { keyPrefix: 'apparence' })
  const { icone: Apercu, pastille } = apparenceIcone(valeur.icone, valeur.couleur)
  return (
    <div className="flex flex-col gap-3.5">
      <Champ id="apparence-icone" label={t('icone')} aide={aide}>
        <ToggleGroup type="single" value={valeur.icone} onValueChange={(v) => v && onChange({ ...valeur, icone: v as CleIconeFormation })} aria-label={t('icone')} className="grid grid-cols-6 gap-2 sm:grid-cols-11">
          {CLES_ICONES_FORMATIONS.map((cle) => {
            const Icone = ICONES_FORMATIONS[cle].icone
            return (
              <ToggleGroupItem key={cle} value={cle} aria-label={t(`icones.${cle}`)} title={t(`icones.${cle}`)} className={cn('size-10 rounded-md border border-transparent p-0 hover:border-input data-[state=on]:border-foreground data-[state=on]:ring-2 data-[state=on]:ring-foreground', COULEURS_ICONES[valeur.couleur], PASTILLE_CHOISIE[valeur.couleur])}>
                <Icone className="size-5" aria-hidden />
              </ToggleGroupItem>
            )
          })}
        </ToggleGroup>
      </Champ>
      <Champ id="apparence-couleur" label={t('couleur')}>
        <ToggleGroup type="single" value={valeur.couleur} onValueChange={(v) => v && onChange({ ...valeur, couleur: v as CleCouleurIcone })} aria-label={t('couleur')} className="flex flex-wrap gap-2.5">
          {CLES_COULEURS_ICONES.map((c) => (
            <ToggleGroupItem key={c} value={c} aria-label={t(`couleurs.${c}`)} title={t(`couleurs.${c}`)} className={cn('size-8 rounded-full border-2 border-card p-0 ring-1 ring-border data-[state=on]:ring-2 data-[state=on]:ring-foreground', PLEINE[c])} />
          ))}
        </ToggleGroup>
      </Champ>
      <div className="flex items-center gap-3 rounded-lg border border-border bg-muted p-3">
        <span className={cn('grid size-12 shrink-0 place-items-center rounded-lg', pastille)}>
          <Apercu className="size-6" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-meta text-muted-foreground">{t('apercu')}</span>
          <b className="truncate text-ui text-foreground">{nom || t('sansNom')}</b>
        </span>
      </div>
    </div>
  )
}
