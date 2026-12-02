import { ChevronDown, ChevronRight } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'
import { CLE_PAYS, rechercheLieu, type Lieu, type StatutLieu } from '@/modules/admin/referentiels/decoupage-geographique/hooks/useDecoupage'

/** Retrait de chaque profondeur (10 px + 18 px par niveau, comme le canevas). */
const RETRAITS = ['pl-2.5', 'pl-7', 'pl-[46px]', 'pl-16'] as const

/**
 * L'arbre du découpage (ordinateur) : le pays, ses régions, et le chemin du
 * lieu ouvert déplié. Chaque ligne mène au lieu ; la pastille donne le nombre
 * d'établissements placés ; un lieu désactivé est barré.
 */
export function ArbreLieux({ courant, lieu, statut, onOuvrir }: { courant: Lieu; lieu: (cle: string) => Lieu; statut: (l: Lieu) => StatutLieu; onOuvrir: () => void }) {
  const { t } = useTranslation('admin-referentiels')
  const chemin = [...courant.parents, courant.cle]
  const lignes: { l: Lieu; profondeur: number }[] = []
  const pousser = (cle: string, profondeur: number) => {
    const l = lieu(cle)
    lignes.push({ l, profondeur })
    if (chemin.includes(cle)) l.enfants.forEach((c) => pousser(c, profondeur + 1))
  }
  pousser(CLE_PAYS, 0)

  return (
    <nav aria-label={t('geo.arbre')} className="hidden max-h-[760px] flex-col gap-0.5 overflow-y-auto rounded-lg border border-border bg-card p-2 xl:flex">
      {lignes.map(({ l, profondeur }) => {
        const ouvert = chemin.includes(l.cle) && l.enfants.length > 0
        const choisi = l.cle === courant.cle
        const actif = statut(l).actif
        const Chevron = ouvert ? ChevronDown : ChevronRight
        return (
          <Link
            key={l.cle}
            to="/admin/referentiels/decoupage-geographique"
            search={rechercheLieu(l.cle)}
            onClick={onOuvrir}
            aria-current={choisi ? 'page' : undefined}
            aria-expanded={l.enfants.length ? ouvert : undefined}
            className={cn(
              'flex min-h-[38px] w-full items-center gap-1.5 rounded-md py-1.5 pr-3 text-left text-foreground no-underline hover:bg-accent',
              RETRAITS[Math.min(profondeur, 3)],
              choisi && 'bg-primary-soft shadow-[inset_3px_0_0_var(--color-primary)] hover:bg-primary-soft',
            )}
          >
            {l.enfants.length ? <Chevron className="size-4 flex-none text-muted-foreground" aria-hidden /> : <span className="size-4 flex-none" aria-hidden />}
            <span className={cn('min-w-0 flex-1 truncate text-sm', choisi || profondeur < 2 ? 'font-bold' : 'font-medium', !actif && 'text-subtle-foreground line-through')}>{l.nom}</span>
            {l.places.length > 0 && (
              <span title={t('geo.etablissementsPlaces')} className="grid h-[22px] min-w-6 flex-none place-items-center rounded-full bg-secondary px-[7px] text-xs font-bold text-foreground-soft">
                {num(l.places.length)}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
