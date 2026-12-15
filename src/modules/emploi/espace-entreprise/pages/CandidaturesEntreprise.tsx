import { useTranslation } from 'react-i18next'
import { EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { ROUTES } from '@/shared/utils/routes'
import { ListeCandidatures } from '@/modules/emploi/espace-entreprise/components/ListeCandidatures'
import { BoutonProfilsSuggeres } from '@/modules/emploi/espace-entreprise/components/BoutonProfilsSuggeres'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'

/**
 * « Candidatures » (canevas « Entreprise › Candidatures ») : toutes les
 * candidatures reçues, filtrables par offre (`?offre=`), et « Profils suggérés
 * par YIBOLO » en tête (pour l'offre choisie, sinon au choix parmi les offres).
 */
export function CandidaturesEntreprise() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const { t: tc } = useTranslation()
  const [recherche] = useParametresRecherche()
  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: t('titre') }]}
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <ChargementDonnees fallback={null}>
            <BoutonProfilsSuggeres offreId={recherche.get('offre') ?? undefined} />
          </ChargementDonnees>
        }
      />
      <ChargementDonnees fallback={<SquelettePro cartes={1} entete={false} />}>
        <ListeCandidatures />
      </ChargementDonnees>
    </div>
  )
}
