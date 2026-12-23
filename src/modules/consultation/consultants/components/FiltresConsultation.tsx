import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarCheck, Funnel, MapPin, RotateCcw, type LucideIcon } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { cn } from '@/shared/utils/cn'
import type { OptionFiltre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { CaseFiltre } from '@/modules/ecole/etablissements/components/liste/Vues'

/** Une rubrique à cocher de « Affiner les résultats » (Type de service, Mode d’intervention, Domaine…). */
export type RubriqueCases = { cle: string; titre: string; icone: LucideIcon; options: OptionFiltre[]; coches: string[]; defile?: boolean }

/**
 * « Affiner les résultats » de la liste Consultation (image du client,
 * 2026-12-23), sur le modèle de celui des auto-écoles : la localisation
 * (région, ville), puis chaque rubrique à cocher avec le nombre de résultats
 * de chaque choix (plusieurs possibles), « Disponible cette semaine » et
 * « Réinitialiser les filtres ». Sur ordinateur seulement : sur téléphone,
 * les mêmes filtres sont dans la barre du haut et la rangée de pilules.
 */
export function FiltresConsultation({
  localisation,
  rubriques,
  dispo,
  onCocher,
  onReinitialiser,
}: {
  localisation: ReactNode
  rubriques: RubriqueCases[]
  dispo: { libelle: string; actif: boolean; onChange: (actif: boolean) => void }
  onCocher: (cle: string, valeurs: string[]) => void
  onReinitialiser: () => void
}) {
  const { t } = useTranslation('consultation', { keyPrefix: 'liste.affiner' })
  const titreRubrique = (Icone: LucideIcon, titre: string) => (
    <h3 className="flex items-center gap-2 px-1.5 pb-1 text-sm font-extrabold text-foreground">
      <Icone className="size-[18px] text-primary" aria-hidden />
      {titre}
    </h3>
  )
  return (
    <aside aria-label={t('titre')} className="hidden flex-col gap-4 rounded-lg border border-border bg-card p-3 lg:sticky lg:top-24 lg:flex">
      <h2 className="flex items-center gap-2 border-b border-border px-1.5 pb-3 text-ui font-extrabold text-foreground">
        <Funnel className="size-5 text-primary" aria-hidden />
        {t('titre')}
      </h2>
      <section className="flex flex-col gap-2">
        {titreRubrique(MapPin, t('localisation'))}
        {localisation}
      </section>
      {rubriques.map(
        (r) =>
          r.options.length > 0 && (
            <section key={r.cle} className="flex flex-col gap-1">
              {titreRubrique(r.icone, r.titre)}
              <ul className={cn('flex flex-col gap-0.5', r.defile && 'max-h-60 overflow-y-auto')}>
                {r.options.map((o) => (
                  <li key={o.valeur}>
                    <CaseFiltre coche={r.coches.includes(o.valeur)} libelle={o.libelle} nombre={o.nombre ?? 0} onChange={(c) => onCocher(r.cle, c ? [...r.coches, o.valeur] : r.coches.filter((v) => v !== o.valeur))} />
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
      <section className="flex flex-col gap-1">
        {titreRubrique(CalendarCheck, t('disponibilite'))}
        <CaseFiltre coche={dispo.actif} libelle={dispo.libelle} onChange={dispo.onChange} />
      </section>
      <Button variant="secondary" className="w-full" onClick={onReinitialiser}>
        <RotateCcw aria-hidden />
        {t('reinitialiser')}
      </Button>
    </aside>
  )
}
