import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { preferencesDe } from '@/modules/admin/parametres/reglagesAdmin'
import { ChoixPeriode } from '@/shared/blocs/ChoixPeriode'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { Button } from '@/shared/shadcn/button'
import type { Periode } from '@/shared/utils/periodes'
import { OngletAccueil, OngletAudience, OngletComptes, OngletEcole } from '@/modules/admin/statistiques/components/OngletsStatistiques'
import { estOngletStatistiques, ONGLETS_STATISTIQUES } from '@/modules/admin/statistiques/statistiquesCalculs'
import { OngletConsultation } from '@/modules/admin/statistiques/components/OngletConsultation'
import { OngletEmploi } from '@/modules/admin/statistiques/components/OngletEmploi'

/** 2. Statistiques (planches « Statistiques ») : Audience, École, Accueil, Comptes, sur la période choisie. */
export function Statistiques() {
  const { t } = useTranslation('admin-statistiques')
  const { onglet: segment } = useParams({ strict: false })
  const onglet = estOngletStatistiques(segment) ? segment : 'audience'
  // La période par défaut est celle choisie dans Paramètres › Préférences.
  const moi = useAdministrateur()
  const [periode, setPeriode] = useState<Periode>(preferencesDe(moi).periode)

  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('administration')}
            </ElementFil>
            <ElementFil to="/admin/statistiques/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
            {onglet !== 'audience' && (
              <ElementFil to="/admin/statistiques/{-$onglet}" params={{ onglet }} activeOptions={{ exact: true }}>
                {t(`onglets.${onglet}`)}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button variant="outline" className="w-full md:w-auto" onClick={() => window.print()}>
            {t('exporter')}
          </Button>
        }
        onglets={
          <OngletsPage>
            {ONGLETS_STATISTIQUES.map((o) => (
              <OngletLien key={o} to="/admin/statistiques/{-$onglet}" params={{ onglet: o === 'audience' ? undefined : o }} activeOptions={{ exact: true }}>
                {t(`onglets.${o}`)}
              </OngletLien>
            ))}
          </OngletsPage>
        }
      />
      <ChoixPeriode valeur={periode} onChange={setPeriode} />
      {onglet === 'audience' && <OngletAudience periode={periode} />}
      {onglet === 'ecole' && <OngletEcole periode={periode} />}
      {onglet === 'emploi' && <OngletEmploi periode={periode} />}
      {onglet === 'consultation' && <OngletConsultation periode={periode} />}
      {onglet === 'accueil' && <OngletAccueil periode={periode} />}
      {onglet === 'comptes' && <OngletComptes periode={periode} />}
    </>
  )
}
