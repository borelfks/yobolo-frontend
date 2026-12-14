import { useTranslation } from 'react-i18next'
import { TRIS_DU_FIL } from '@/modules/communaute/accueil/accueilFil'
import { useFiltresDuFil } from '@/modules/communaute/accueil/hooks/useFiltresDuFil'
import { useSuiteAuDefilement } from '@/modules/communaute/accueil/hooks/useSuiteAuDefilement'
import { SquelettePublication } from '@/modules/communaute/accueil/components/GrilleAccueil'
import { ErrorState } from '@/shared/blocs/Etats'
import { SkeletonZone } from '@/shared/blocs/Squelettes'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'

/** « Trier par : Plus récentes ▾ » sous la barre du fil, après un filet (canevas). */
export function LigneDeTri() {
  const { t } = useTranslation('accueil')
  const { filtres, changer } = useFiltresDuFil()
  return (
    <div className="flex items-center gap-1.5 px-3 py-1 text-xs text-muted-foreground lg:px-0.5 lg:py-0">
      <span className="h-px flex-1 bg-border-strong" aria-hidden />
      <span>{t('tri.libelle')}</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="link" className="text-xs text-foreground">
            {t(`tri.${filtres.tri}`)} ▾
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuRadioGroup value={filtres.tri} onValueChange={(v) => changer({ tri: TRIS_DU_FIL.find((x) => x === v) ?? 'recentes' })}>
            {TRIS_DU_FIL.map((tri) => (
              <DropdownMenuRadioItem key={tri} value={tri}>
                {t(`tri.${tri}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/**
 * La suite du fil (lue par pages, décision du 2026-12-14) : à l'approche du
 * bas, la page suivante est demandée ; pendant qu'elle arrive, une publication
 * en squelette ; si elle n'arrive pas, « Réessayer ». « 10 sur 16
 * publications » dessous ; « Afficher plus de publications » ne reste que si
 * le navigateur ne sait pas suivre le défilement.
 */
export function SuiteDuFil({ affichees, total, enCours, echec, onPlus, onReessayer }: { affichees: number; total: number; enCours: boolean; echec: boolean; onPlus: () => void; onReessayer: () => void }) {
  const { t } = useTranslation('accueil')
  const { repere, possible } = useSuiteAuDefilement(onPlus, affichees, !echec)
  return (
    <>
      {enCours && (
        <SkeletonZone>
          <SquelettePublication />
        </SkeletonZone>
      )}
      {echec && <ErrorState titre={t('fil.echecSuite')} onRetry={onReessayer} className="rounded-none border-x-0 lg:rounded-lg lg:border-x" />}
      <div ref={repere} className="flex flex-col items-center gap-2 py-3">
        <span className="text-xs text-muted-foreground">{t('fil.affichees', { affichees, count: total })}</span>
        {!possible && !enCours && !echec && (
          <Button variant="secondary" size="sm" onClick={onPlus}>
            {t('fil.plus')}
          </Button>
        )}
      </div>
    </>
  )
}
