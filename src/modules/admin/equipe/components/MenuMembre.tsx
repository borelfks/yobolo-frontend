import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { majAdministrateur, retirerAdministrateur } from '@/modules/admin/equipe/equipeMembres'
import { ajouterAuJournal } from '@/modules/admin/journal'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import type { Administrateur, EntreeJournal } from '@/modules/admin/types'

type Confirmation = 'retirer' | 'annuler' | null

/**
 * Le menu « … » d'un membre de l'équipe (planche Équipe) :
 * - invitation envoyée : Renvoyer l'invitation · Annuler l'invitation ;
 * - membre : Nommer super administrateur / administrateur · Désactiver ou
 *   Réactiver · Retirer de l'équipe (avec confirmation).
 * Chaque action est enregistrée et ajoute une ligne au journal.
 */
export function MenuMembre({ membre: m, auteur }: { membre: Administrateur; auteur: string }) {
  const { t, i18n } = useTranslation('admin-equipe')
  const [confirmation, setConfirmation] = useState<Confirmation>(null)
  const invitation = m.statut === 'Invitation envoyée'
  const fr = i18n.getFixedT('fr', 'admin-equipe')

  const agir = async (faire: () => Promise<unknown>, objet: string, ton: EntreeJournal['ton'], succes: string) => {
    try {
      await faire()
      await ajouterAuJournal({ qui: auteur, action: fr('journal.action'), objet, ton })
      toast.success(succes)
    } catch (e) {
      console.error(e)
      toast.error(t('erreur'))
    }
  }

  const renvoyer = () => agir(async () => undefined, fr('journal.renvoi', { nom: m.nom }), 'amber', t('menu.renvoye', { nom: m.nom }))
  const changerRole = () => {
    const role = m.role === 'super' ? 'admin' : 'super'
    return agir(() => majAdministrateur(m, { role }), fr('journal.role', { nom: m.nom, role: fr(`roles.${role}`).toLowerCase() }), 'blue', t('menu.roleChange', { nom: m.nom, role: t(`roles.${role}`).toLowerCase() }))
  }
  const basculerStatut = () => {
    const actif = m.statut === 'Actif'
    return agir(
      () => majAdministrateur(m, { statut: actif ? 'Désactivé' : 'Actif' }),
      fr(actif ? 'journal.desactive' : 'journal.reactive', { nom: m.nom }),
      actif ? 'red' : 'green',
      t(actif ? 'menu.desactive' : 'menu.reactive', { nom: m.nom }),
    )
  }
  const retirer = () =>
    agir(() => retirerAdministrateur(m), fr(invitation ? 'journal.annule' : 'journal.retire', { nom: m.nom }), 'red', t(invitation ? 'menu.annule' : 'menu.retire', { nom: m.nom }))

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t('menu.aria', { nom: m.nom })}>
            <MoreHorizontal className="size-[18px]" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          {invitation ? (
            <>
              <DropdownMenuItem onSelect={() => void renvoyer()}>{t('menu.renvoyer')}</DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmation('annuler')}>
                {t('menu.annuler')}
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => void changerRole()}>{t(m.role === 'super' ? 'menu.nommerAdmin' : 'menu.nommerSuper')}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void basculerStatut()}>{t(m.statut === 'Actif' ? 'menu.desactiver' : 'menu.reactiver')}</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmation('retirer')}>
                {t('menu.retirer')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmation !== null} onOpenChange={(o) => !o && setConfirmation(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-extrabold">{t(confirmation === 'annuler' ? 'confirmer.annulerTitre' : 'confirmer.retirerTitre', { nom: m.nom })}</AlertDialogTitle>
            <AlertDialogDescription>{t(confirmation === 'annuler' ? 'confirmer.annulerTexte' : 'confirmer.retirerTexte', { nom: m.nom })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('confirmer.garder')}</AlertDialogCancel>
            <AlertDialogAction variant="destructive-solid" onClick={() => void retirer()}>
              {t(confirmation === 'annuler' ? 'menu.annuler' : 'menu.retirer')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
