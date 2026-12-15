import { useTranslation } from 'react-i18next'
import { EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { ROUTES } from '@/shared/utils/routes'
import { ListeCandidatures } from '@/modules/emploi/espace-entreprise/components/ListeCandidatures'

/**
 * « Candidatures » (canevas « Entreprise › Candidatures ») : toutes les
 * candidatures reçues, filtrables par offre (`?offre=`).
 */
export function CandidaturesEntreprise() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const { t: tc } = useTranslation()
  return (
    <div className="flex flex-col gap-2">
      <EntetePro racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }} miettes={[{ label: t('titre') }]} titre={t('titre')} sousTitre={t('sousTitre')} />
      <ChargementDonnees fallback={<SquelettePro cartes={1} entete={false} />}>
        <ListeCandidatures />
      </ChargementDonnees>
    </div>
  )
}
