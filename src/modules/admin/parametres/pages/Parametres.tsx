import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { OngletCompte } from '@/modules/admin/parametres/components/OngletCompte'
import { OngletJournal } from '@/modules/admin/parametres/components/OngletJournal'
import { OngletNotifications } from '@/modules/admin/parametres/components/OngletNotifications'
import { OngletPlateforme } from '@/modules/admin/parametres/components/OngletPlateforme'
import { OngletPreferences } from '@/modules/admin/parametres/components/OngletPreferences'
import { OngletSecurite } from '@/modules/admin/parametres/components/OngletSecurite'
import { estOngletParametres, ONGLETS_PARAMETRES } from '@/modules/admin/parametres/parametresOnglets'

/** 13. Paramètres : Mon compte, Sécurité, Notifications, Préférences, Plateforme, Journal d'activité. */
export function Parametres() {
  const { t } = useTranslation('admin-parametres')
  const { onglet: segment } = useParams({ strict: false })
  const onglet = estOngletParametres(segment) ? segment : 'compte'
  const moi = useAdministrateur()
  if (!moi) return null

  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('administration')}
            </ElementFil>
            <ElementFil to="/admin/parametres/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
            {onglet !== 'compte' && (
              <ElementFil to="/admin/parametres/{-$onglet}" params={{ onglet }} activeOptions={{ exact: true }}>
                {t(`onglets.${onglet}`)}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        onglets={
          <OngletsPage>
            {ONGLETS_PARAMETRES.map((o) => (
              <OngletLien key={o} to="/admin/parametres/{-$onglet}" params={{ onglet: o === 'compte' ? undefined : o }} activeOptions={{ exact: true }}>
                {t(`onglets.${o}`)}
              </OngletLien>
            ))}
          </OngletsPage>
        }
      />
      {/* `key` : un onglet repart des valeurs enregistrées quand l'administrateur change. */}
      {onglet === 'compte' && <OngletCompte key={moi.id} moi={moi} />}
      {onglet === 'securite' && <OngletSecurite key={moi.id} moi={moi} />}
      {onglet === 'notifications' && <OngletNotifications key={moi.id} moi={moi} />}
      {onglet === 'preferences' && <OngletPreferences key={moi.id} moi={moi} />}
      {onglet === 'plateforme' && <OngletPlateforme key={moi.id} moi={moi} />}
      {onglet === 'journal' && <OngletJournal key={moi.id} moi={moi} />}
    </>
  )
}
