import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import { useActionsModeration } from '@/modules/admin/moderation/hooks/useActionsModeration'
import type { LigneModeration } from '@/modules/admin/moderation/hooks/useModeration'
import { couper, estMasque } from '@/modules/admin/moderation/moderationRegles'
import { FenetreMasquer } from './FenetreMasquer'
import { ApercuDuContenu } from './ApercuDuContenu'
import { ApercuContenu, Confirmation } from './Fenetres'

type Fenetre = 'masquer' | 'voir' | 'supprimer' | null

/**
 * Les actions d'une ligne de modération : « Masquer » (fenêtre 8.5) ou
 * « Rétablir », puis le menu « … » (« Voir la publication » / « Voir sur la
 * page » selon l'onglet, « Supprimer » avec confirmation).
 */
/** Ce que « Voir » ouvre, selon l'onglet : son libellé et le titre de la fenêtre. */
const VOIR = {
  publication: { action: 'actions.voirPublication', titre: 'apercu.publication' },
  avis: { action: 'actions.voirAvis', titre: 'apercu.avis' },
  commentaire: { action: 'actions.voirCommentaire', titre: 'apercu.commentaire' },
  contenu: { action: 'actions.voirContenu', titre: 'apercu.contenu' },
  offre: { action: 'actions.voirOffre', titre: 'apercu.offreTitre' },
} as const

export function ActionsModeration({ ligne, voir }: { ligne: LigneModeration; voir?: keyof typeof VOIR }) {
  const { t } = useTranslation('admin-moderation')
  const { t: tc } = useTranslation()
  const actions = useActionsModeration()
  const [fenetre, setFenetre] = useState<Fenetre>(null)
  const [retablissement, setRetablissement] = useState(false)
  const ouvrir = (f: Fenetre) => (o: boolean) => setFenetre(o ? f : null)

  const retablir = async () => {
    setRetablissement(true)
    await actions.retablir(ligne)
    setRetablissement(false)
  }

  return (
    <>
      {estMasque(ligne.statut) ? (
        <Button variant="secondary" size="sm" className="text-meta" loading={retablissement} onClick={() => void retablir()}>
          {t('actions.retablir')}
        </Button>
      ) : (
        <Button variant="outline" size="sm" className="text-meta" onClick={() => setFenetre('masquer')}>
          {t('actions.masquer')}
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={tc('tableau.plusActions')}>
            <MoreHorizontal className="size-[18px]" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {voir && <DropdownMenuItem onSelect={() => setFenetre('voir')}>{t(VOIR[voir].action)}</DropdownMenuItem>}
          <DropdownMenuItem variant="destructive" onSelect={() => setFenetre('supprimer')}>
            {t('actions.supprimer')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <FenetreMasquer ouverte={fenetre === 'masquer'} onOpenChange={ouvrir('masquer')} qui={ligne.qui} texte={couper(ligne.texte.replace(/\s+/g, ' '), 140)} onMasquer={(motif, traiter, message) => actions.masquer(ligne, motif, traiter, message)} />
      {voir && (
        <ApercuContenu ouverte={fenetre === 'voir'} onOpenChange={ouvrir('voir')} titre={t(VOIR[voir].titre)} qui={ligne.qui} pleinePage={voir === 'publication' ? 'publication' : voir === 'offre' ? 'offre' : undefined}>
          <ApercuDuContenu cible={ligne.cible} texte={ligne.texte} />
        </ApercuContenu>
      )}
      <Confirmation
        ouverte={fenetre === 'supprimer'}
        onOpenChange={ouvrir('supprimer')}
        titre={t('supprimer.titre')}
        texte={t('supprimer.texte')}
        action={t('actions.supprimer')}
        onConfirmer={() => actions.supprimer(ligne)}
      />
    </>
  )
}
