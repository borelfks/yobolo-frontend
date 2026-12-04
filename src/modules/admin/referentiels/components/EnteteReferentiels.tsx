import { useTranslation } from 'react-i18next'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { ONGLETS_REFERENTIELS } from '@/modules/admin/referentiels/referentiels'

/** L'en-tête de la rubrique Référentiels (10.1 à 10.13) : fil, titre, sous-titre et les six onglets. */
export function EnteteReferentiels() {
  const { t } = useTranslation('admin-referentiels')
  return (
    <EntetePage
      fil={
        <FilAriane>
          <ElementFil to="/admin/referentiels/{-$onglet}" activeOptions={{ exact: false, includeSearch: false }}>
            {t('titre')}
          </ElementFil>
        </FilAriane>
      }
      titre={t('titre')}
      sousTitre={t('sousTitre')}
      onglets={
        <OngletsPage>
          {ONGLETS_REFERENTIELS.map((o) => (
            <OngletLien key={o} to="/admin/referentiels/{-$onglet}" params={{ onglet: o === 'expertise' ? undefined : o }} activeOptions={{ exact: true, includeSearch: false }}>
              {t(`onglets.${o}`)}
            </OngletLien>
          ))}
          <OngletLien to="/admin/referentiels/decoupage-geographique" activeOptions={{ exact: true, includeSearch: false }}>
            {t('onglets.decoupage')}
          </OngletLien>
        </OngletsPage>
      }
    />
  )
}
