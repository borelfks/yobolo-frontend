import { FileText, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CarteVerte } from '@/shared/blocs/RubriquesPliables'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Parcours vérifié », à droite de la liste des contrats d'apprentissage
 * (image du client, 2026-12-24) : son texte, et « Préparer mon dossier »
 * (le profil professionnel, que YIBOLO vérifie). Pliable sur téléphone.
 */
export function ParcoursVerifie() {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste.parcours' })
  return (
    <CarteVerte icone={ShieldCheck} titre={t('titre')}>
      <p className="text-sm text-foreground-soft">{t('texte')}</p>
      <Button asChild className="w-full">
        <Lien to={ROUTES.profilPro()}>
          <FileText className="size-[18px]" aria-hidden />
          {t('preparer')}
        </Lien>
      </Button>
    </CarteVerte>
  )
}
