import { useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { useCollectionWhenReady } from '@/data'
import { CadrePro } from './CadrePro'
import { GardeEspace } from './espaces/GardeEspace'
import { MenuPro } from './MenuPro'
import { menuPro, rubriqueOuverte } from './navConfig'

/**
 * Le cadre de l'espace professionnel (canevas « Espace professionnel ») :
 * celui de tous les espaces de gestion (`CadrePro`), avec le menu de
 * l'établissement. On y entre quand l'école est l'espace actif (GardeEspace).
 */
export function ProLayout() {
  const { t } = useTranslation('layout')
  const { account } = useSession()
  const { pathname } = useLocation()
  // Le type de l'établissement géré, sans attendre la base : le menu d'une auto-école n'est pas celui d'une école.
  const type = useCollectionWhenReady('etablissements')?.find((e) => e.id === account?.ecoleId)?.type
  return (
    <GardeEspace genre="ecole">
      <CadrePro Menu={MenuPro} libelleMenu={t('pro.menuMobile')} rubrique={t(rubriqueOuverte(menuPro(type), pathname).labelKey)} />
    </GardeEspace>
  )
}
