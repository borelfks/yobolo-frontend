import { useTranslation } from 'react-i18next'
import { VerificationCode } from '@/modules/compte/auth/components/VerificationCode'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'

/**
 * « Confirmez votre nouveau numéro » : un nouveau numéro de téléphone n'est
 * enregistré qu'après le code reçu dessus, partout où il se change (Mon profil,
 * profil professionnel, Paramètres › Compte, Coordonnées d'une école ou d'une
 * entreprise, compte de l'équipe YIBOLO ; 2026-12-28 ; un seul code). `telephone` : le numéro mis en forme ; rien d'ouvert sans lui.
 */
export function ConfirmerNumero({ telephone, onFermer, onVerifie }: { telephone?: string; onFermer: () => void; onVerifie: () => Promise<void> }) {
  const { t } = useTranslation('auth', { keyPrefix: 'confirmerNumero' })
  return (
    <Dialog open={!!telephone} onOpenChange={(o) => !o && onFermer()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-lg font-extrabold">{t('titre')}</DialogTitle>
        </DialogHeader>
        {telephone && <VerificationCode telephone={telephone} libelleBouton={t('bouton')} onVerifie={onVerifie} />}
      </DialogContent>
    </Dialog>
  )
}
