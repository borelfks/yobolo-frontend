import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { cn } from '@/shared/utils/cn'

/** Une information lue : son libellé et sa valeur (vide : « Non renseigné »). */
export type ElementLecture = { cle: string; libelle: string; valeur?: ReactNode; /** Toute la largeur (un long texte, une adresse). */ large?: boolean }

/**
 * Le mode lecture d'un formulaire de profil (demande du 2026-12-28 : « les champs
 * restent toujours en mode modification ») : les informations en texte simple,
 * libellé au-dessus de la valeur, sur 2 ou 3 colonnes (une sur téléphone). Un seul code
 * pour tous les profils (personne, école, entreprise, consultant) ; « Modifier »
 * (`BoutonModifier`) ouvre les champs.
 */
export function ListeLecture({ elements, colonnes = 2, className }: { elements: ElementLecture[]; colonnes?: 2 | 3; className?: string }) {
  const { t } = useTranslation()
  return (
    <dl className={cn('grid gap-x-6 gap-y-4', colonnes === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2', className)}>
      {elements.map((e) => {
        const vide = e.valeur === undefined || e.valeur === null || e.valeur === '' || (Array.isArray(e.valeur) && e.valeur.length === 0)
        return (
          <div key={e.cle} className={cn('flex min-w-0 flex-col gap-1', e.large && 'sm:col-span-full')}>
            <dt className="text-xs font-bold text-muted-foreground">{e.libelle}</dt>
            <dd className={cn('text-sm break-words whitespace-pre-line', vide ? 'text-muted-foreground italic' : 'font-semibold text-foreground')}>{vide ? t('lecture.nonRenseigne') : e.valeur}</dd>
          </div>
        )
      })}
    </dl>
  )
}

/** « Modifier » : passe un profil du mode lecture au mode modification. */
export function BoutonModifier({ onClick, libelle, className }: { onClick: () => void; libelle?: string; className?: string }) {
  const { t } = useTranslation()
  return (
    <Button type="button" variant="secondary" size="sm" className={cn('shrink-0', className)} onClick={onClick}>
      <Pencil aria-hidden />
      {libelle ?? t('lecture.modifier')}
    </Button>
  )
}
