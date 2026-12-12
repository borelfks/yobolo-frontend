import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Clock, OctagonX } from 'lucide-react'
import { EntetePro } from '@/shared/blocs/BlocsPro'
import { Encadre } from '@/shared/blocs/Formulaire'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Badge } from '@/shared/shadcn/badge'
import type { Expert, StatutVerification } from '@/shared/types'
import { CLE_VERIFICATION, statutConsultant, TON_VERIFICATION } from '@/shared/utils/consultation'
import { ROUTES } from '@/shared/utils/routes'

/** Le bandeau d'un consultant pas encore vérifié (ou refusé) : sa page et ses services ne sont pas encore montrés aux clients. */
export function BandeauVerification({ moi }: { moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'bandeau' })
  const statut = statutConsultant(moi)
  if (statut === 'Validé') return null
  return (
    <Encadre ton={statut === 'Refusé' ? 'erreur' : 'attention'} icone={statut === 'Refusé' ? OctagonX : Clock} className="rounded-md max-lg:mx-4">
      {statut === 'Refusé' ? (moi.motifRefus ? t('refuse', { motif: moi.motifRefus }) : t('refuseSansMotif')) : t('enAttente')}
    </Encadre>
  )
}

/** L'en-tête d'une page de l'espace du consultant : le fil (« Mon espace › … »), le titre, les actions, les onglets. */
export function EnteteEspace({ titre, sousTitre, miettes, actions, onglets, milieu }: { titre: string; sousTitre: string; miettes?: { label: string; to?: string }[]; actions?: ReactNode; onglets?: { label: string; to: string }[]; milieu?: ReactNode }) {
  const { t } = useTranslation('consultant')
  return <EntetePro racine={{ label: t('fil'), to: ROUTES.espaceConsultant.root }} miettes={miettes ?? [{ label: titre }]} titre={titre} sousTitre={sousTitre} actions={actions} onglets={onglets} milieu={milieu} />
}

/** Confirmer le retrait d'un élément (expertise, expérience, réalisation, service) : on ne peut pas le défaire. */
export function ConfirmerRetrait({ ouverte, titre, texte, garder, retirer, onFermer, onConfirmer }: { ouverte: boolean; titre: string; texte: string; garder: string; retirer: string; onFermer: () => void; onConfirmer: () => void }) {
  return (
    <AlertDialog open={ouverte} onOpenChange={(o) => !o && onFermer()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titre}</AlertDialogTitle>
          <AlertDialogDescription>{texte}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{garder}</AlertDialogCancel>
          <AlertDialogAction variant="destructive-solid" onClick={onConfirmer}>
            {retirer}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** La vérification d'une expertise ou d'un document par YIBOLO : « En cours de vérification », « Vérifié par YIBOLO », « Refusé ». */
export function BadgeVerification({ statut }: { statut: StatutVerification }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.verification' })
  return <Badge variant={TON_VERIFICATION[statut]}>{t(CLE_VERIFICATION[statut])}</Badge>
}
