import { useTranslation } from 'react-i18next'
import { CarFront, Funnel, RotateCcw } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import type { OptionFiltre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { CaseFiltre } from '@/modules/ecole/etablissements/components/liste/Vues'

/**
 * « Affiner la recherche » (liste des auto-écoles, maquette page 34) : les
 * types de permis à cocher, chacun avec son icône et son nombre
 * d'auto-écoles (plusieurs possibles), et « Réinitialiser les filtres ». Le
 * lieu se choisit dans la barre du haut (pas de « Localisation » ici, demande
 * du 2026-12-21). Gardés dans l'adresse. Sur ordinateur seulement : sur
 * téléphone, la barre du haut porte le permis.
 */
export function FiltresAutoEcoles({ permis, coches, total, onPermis, onReinitialiser }: { permis: OptionFiltre[]; coches: string[]; total: number; onPermis: (valeurs: string[]) => void; onReinitialiser: () => void }) {
  const { t } = useTranslation('driving-schools', { keyPrefix: 'liste.affiner' })
  return (
    <aside aria-label={t('titre')} className="hidden flex-col gap-4 rounded-lg border border-border bg-card p-3 lg:sticky lg:top-24 lg:flex">
      <h2 className="flex items-center gap-2 border-b border-border px-1.5 pb-3 text-ui font-extrabold text-foreground">
        <Funnel className="size-5 text-primary" aria-hidden />
        {t('titre')}
      </h2>
      <section className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2 px-1.5 pb-1 text-sm font-extrabold text-foreground">
          <CarFront className="size-[18px] text-primary" aria-hidden />
          {t('permis')}
        </h3>
        <ul className="flex flex-col gap-0.5">
          <li>
            <CaseFiltre coche={coches.length === 0} libelle={t('tousPermis')} nombre={total} onChange={() => onPermis([])} />
          </li>
          {permis.map((o) => (
            <li key={o.valeur}>
              <CaseFiltre coche={coches.includes(o.valeur)} libelle={o.libelle} nombre={o.nombre ?? 0} icone={o.icone} pastille="text-muted-foreground" onChange={(c) => onPermis(c ? [...coches, o.valeur] : coches.filter((v) => v !== o.valeur))} />
            </li>
          ))}
        </ul>
      </section>
      <Button variant="secondary" className="w-full" onClick={onReinitialiser}>
        <RotateCcw aria-hidden />
        {t('reinitialiser')}
      </Button>
    </aside>
  )
}
