import { useTranslation } from 'react-i18next'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { ListeATraiter } from '@/modules/admin/signalements/components/ListeATraiter'
import { ListeTraites } from '@/modules/admin/signalements/components/ListeTraites'
import { useSignalements } from '@/modules/admin/signalements/hooks/useSignalements'
import type { OngletSignalements } from '@/modules/admin/signalements/signalementsRegles'

/**
 * 9. Signalements (planches « AdminSignalements » et « …Traites ») : ce que le
 * public a signalé, à traiter (masquer, ignorer, suspendre l'auteur), puis
 * l'historique des décisions. L'onglet est dans l'adresse (`/signalements/traites`).
 */
export function Signalements({ onglet }: { onglet: OngletSignalements }) {
  const { t } = useTranslation('admin-signalements')
  const { aTraiter, traites } = useSignalements()

  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('fil')}
            </ElementFil>
            <ElementFil to="/admin/signalements/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
            {onglet === 'traites' && (
              <ElementFil to="/admin/signalements/{-$onglet}" params={{ onglet: 'traites' }} activeOptions={{ exact: true }}>
                {t('onglets.fil.traites')}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        onglets={
          <OngletsPage>
            <OngletLien to="/admin/signalements/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('onglets.a-traiter', { count: aTraiter.length })}
            </OngletLien>
            <OngletLien to="/admin/signalements/{-$onglet}" params={{ onglet: 'traites' }} activeOptions={{ exact: true }}>
              {t('onglets.traites')}
            </OngletLien>
          </OngletsPage>
        }
      />
      {onglet === 'a-traiter' ? <ListeATraiter lignes={aTraiter} /> : <ListeTraites lignes={traites} />}
    </>
  )
}
