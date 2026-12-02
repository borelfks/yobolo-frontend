import { MoreHorizontal } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import { rechercheLieu, type Lieu, type StatutLieu } from '@/modules/admin/referentiels/decoupage-geographique/hooks/useDecoupage'

export type ActionsLieu = {
  onRenommer: (l: Lieu) => void
  onDesactiver: (l: Lieu) => void
  onReactiver: (l: Lieu) => void
}

/** Le menu « … » d'une sous-division : Ouvrir, Renommer, Désactiver ou Réactiver (rien si c'est le lieu au-dessus qui est désactivé). */
export function MenuLieu({ lieu, statut, onRenommer, onDesactiver, onReactiver }: { lieu: Lieu; statut: StatutLieu } & ActionsLieu) {
  const { t } = useTranslation('admin-referentiels')
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('geo.menu.aria', { nom: lieu.nom })}>
          <MoreHorizontal className="size-[18px]" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to="/admin/referentiels/decoupage-geographique" search={rechercheLieu(lieu.cle)}>
            {t('geo.menu.ouvrir')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onRenommer(lieu)}>{t('geo.menu.renommer')}</DropdownMenuItem>
        {!statut.herite &&
          (statut.actif ? (
            <DropdownMenuItem variant="destructive" onSelect={() => onDesactiver(lieu)}>
              {t('geo.menu.desactiver')}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => onReactiver(lieu)}>{t('geo.menu.reactiver')}</DropdownMenuItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
