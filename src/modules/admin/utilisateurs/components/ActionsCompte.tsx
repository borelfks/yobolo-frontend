import { useState, type ReactNode } from 'react'
import { MoreHorizontal, Trash2, UserCheck, UserX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import type { StatutCompte } from '@/shared/types'
import { useActionsCompte, type CibleCompte } from '@/modules/admin/utilisateurs/hooks/useActionsCompte'
import { ConfirmerSuppression } from './ConfirmerSuppression'
import { FenetreSuspendre } from './FenetreSuspendre'

/**
 * Les actions d'une ligne de compte (listes Utilisateurs) : « Voir » (lien
 * vers la fiche, donné par la liste), puis le menu « … » : suspendre (avec la
 * fenêtre de la fiche) ou réactiver, et supprimer (avec confirmation).
 */
export function ActionsCompte({ cible, statut, voir }: { cible: CibleCompte; statut: StatutCompte; voir: ReactNode }) {
  const { t } = useTranslation('admin-utilisateurs')
  const { reactiver } = useActionsCompte()
  const [fenetre, setFenetre] = useState<'suspendre' | 'supprimer' | null>(null)
  const fermer = (ouverte: boolean) => !ouverte && setFenetre(null)

  return (
    <>
      {voir}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={t('actions.plus', { nom: cible.nom })}>
            <MoreHorizontal className="size-[18px]" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[220px]">
          {statut === 'Suspendu' ? (
            <DropdownMenuItem onSelect={() => void reactiver(cible)}>
              <UserCheck /> {t('actions.reactiver')}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setFenetre('suspendre')}>
              <UserX /> {t('actions.suspendre')}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setFenetre('supprimer')}>
            <Trash2 /> {t('actions.supprimer')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <FenetreSuspendre cible={cible} ouverte={fenetre === 'suspendre'} surChangement={fermer} />
      <ConfirmerSuppression cible={cible} ouverte={fenetre === 'supprimer'} surChangement={fermer} />
    </>
  )
}

/** Le bouton d'en-tête d'une fiche : « Suspendre le compte » (fenêtre) ou « Réactiver le compte ». */
export function BoutonStatutCompte({ cible, statut }: { cible: CibleCompte; statut: StatutCompte }) {
  const { t } = useTranslation('admin-utilisateurs')
  const { reactiver } = useActionsCompte()
  const [ouverte, setOuverte] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const largeur = 'flex-[1_1_100%] md:flex-none'

  if (statut === 'Suspendu') {
    const faire = async () => {
      setEnvoi(true)
      await reactiver(cible)
      setEnvoi(false)
    }
    return (
      <Button className={largeur} loading={envoi} onClick={() => void faire()}>
        {t('actions.reactiver')}
      </Button>
    )
  }
  return (
    <>
      <Button variant="destructive" className={largeur} onClick={() => setOuverte(true)}>
        {t('actions.suspendre')}
      </Button>
      <FenetreSuspendre cible={cible} ouverte={ouverte} surChangement={setOuverte} />
    </>
  )
}
