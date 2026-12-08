import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ApercuDuContenu } from '@/modules/admin/moderation/components/ApercuDuContenu'
import { ApercuContenu, Confirmation } from '@/modules/admin/moderation/components/Fenetres'
import { useLibelles } from '@/modules/admin/moderation/hooks/useLibelles'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import { useActionsSignalements } from '@/modules/admin/signalements/hooks/useActionsSignalements'
import type { LigneSignalement } from '@/modules/admin/signalements/hooks/useSignalements'

/** Le bouton « … » d'une ligne (menu d'actions). */
function BoutonMenu() {
  const { t } = useTranslation()
  return (
    <DropdownMenuTrigger asChild>
      <Button variant="ghost" size="icon" aria-label={t('tableau.plusActions')}>
        <MoreHorizontal className="size-[18px]" aria-hidden />
      </Button>
    </DropdownMenuTrigger>
  )
}

/** « Voir le contenu » : le signalement (motif, nombre, date) et le contenu visé en entier. */
function ApercuSignalement({ ligne, ouverte, onOpenChange }: { ligne: LigneSignalement; ouverte: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation('admin-signalements')
  const libelles = useLibelles()
  const { s, contenu } = ligne
  return (
    <ApercuContenu
      ouverte={ouverte}
      onOpenChange={onOpenChange}
      titre={t('apercu.titre')}
      qui={contenu?.qui ?? `${libelles.type(s.type)} · ${s.auteur}`}
      details={<p className="text-sm text-muted-foreground">{t('apercu.details', { motif: libelles.motif(s.motif), count: s.nombre, quand: s.quand })}</p>}
      texte={contenu?.texte ?? s.contenu}
      pleinePage={ligne.cible?.table === 'publications' ? 'publication' : ligne.cible?.table === 'offres' ? 'offre' : undefined}
    >
      {ligne.cible && ouverte && <ApercuDuContenu cible={ligne.cible} texte={contenu?.texte ?? s.contenu} />}
    </ApercuContenu>
  )
}

/** Les actions d'un signalement à traiter : « Masquer », « Ignorer », puis « … » (« Voir le contenu », « Suspendre l’auteur »). */
export function ActionsATraiter({ ligne }: { ligne: LigneSignalement }) {
  const { t } = useTranslation('admin-signalements')
  const actions = useActionsSignalements()
  const [fenetre, setFenetre] = useState<'voir' | 'suspendre' | null>(null)
  const [encours, setEncours] = useState<'masquer' | 'ignorer' | null>(null)
  const lancer = async (quoi: 'masquer' | 'ignorer') => {
    setEncours(quoi)
    await actions[quoi](ligne)
    setEncours(null)
  }

  return (
    <>
      <Button variant="destructive" size="sm" className="text-meta" loading={encours === 'masquer'} disabled={encours !== null} onClick={() => void lancer('masquer')}>
        {t('actions.masquer')}
      </Button>
      <Button variant="outline" size="sm" className="text-meta" loading={encours === 'ignorer'} disabled={encours !== null} onClick={() => void lancer('ignorer')}>
        {t('actions.ignorer')}
      </Button>
      <DropdownMenu>
        <BoutonMenu />
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setFenetre('voir')}>{t('actions.voirContenu')}</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" disabled={!ligne.compte} title={ligne.compte ? undefined : t('suspendre.introuvable')} onSelect={() => setFenetre('suspendre')}>
            {t('actions.suspendreAuteur')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ApercuSignalement ligne={ligne} ouverte={fenetre === 'voir'} onOpenChange={(o) => setFenetre(o ? 'voir' : null)} />
      <Confirmation
        ouverte={fenetre === 'suspendre'}
        onOpenChange={(o) => setFenetre(o ? 'suspendre' : null)}
        titre={t('suspendre.titre')}
        texte={t('suspendre.texte', { auteur: ligne.s.auteur })}
        action={t('actions.suspendreAuteur')}
        onConfirmer={() => actions.suspendre(ligne)}
      />
    </>
  )
}

/** L'action d'un signalement traité : « … » › « Revoir la décision » (il revient « À traiter »). */
export function ActionsTraite({ ligne }: { ligne: LigneSignalement }) {
  const { t } = useTranslation('admin-signalements')
  const actions = useActionsSignalements()
  return (
    <DropdownMenu>
      <BoutonMenu />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => void actions.revoir(ligne)}>{t('actions.revoir')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
