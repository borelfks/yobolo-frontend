import { FileText, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CarteVerte } from '@/shared/blocs/RubriquesPliables'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { EMPLOI_ACTIONS_ACTIVES } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Parcours vérifié », à droite de la liste des contrats d'apprentissage
 * (image du client, 2026-12-24) : son texte, et « Préparer mon dossier »
 * (« Préparez votre profil candidat » : le dossier que YIBOLO vérifie). Pliable sur téléphone.
 */
export function ParcoursVerifie() {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste.parcours' })
  // Le dossier est celui d'une personne : une école, une entreprise ou un consultant lit le texte, sans le bouton.
  const candidat = useSession().account?.role === 'utilisateur'
  return (
    <CarteVerte icone={ShieldCheck} titre={t('titre')}>
      <p className="text-sm text-foreground-soft">{t('texte')}</p>
      {!candidat ? null : EMPLOI_ACTIONS_ACTIVES ? (
        <Button asChild className="w-full">
          <Lien to={ROUTES.preparerProfil}>
            <FileText className="size-[18px]" aria-hidden />
            {t('preparer')}
          </Lien>
        </Button>
      ) : (
        <Button className="w-full" disabled>
          <FileText className="size-[18px]" aria-hidden />
          {t('preparer')}
        </Button>
      )}
    </CarteVerte>
  )
}
