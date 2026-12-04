import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import type { OngletAssistance } from '@/modules/admin/assistance/assistanceRegles'
import { FenetreDemande } from '@/modules/admin/assistance/components/FenetreDemande'
import { ListeDemandes } from '@/modules/admin/assistance/components/ListeDemandes'
import { SitesWeb } from '@/modules/admin/assistance/components/SitesWeb'
import { useAssistance } from '@/modules/admin/assistance/hooks/useAssistance'

/**
 * Assistance : les demandes envoyées par le formulaire « Vous ne trouvez pas
 * votre réponse ? » du site (page Aide et contact, bulle d'aide), à traiter
 * puis traitées ; et « Sites web » : les écoles et entreprises sans site web,
 * avec leurs demandes « Être contacté ». L'onglet est dans l'adresse
 * (`/assistance/traitees`, `/assistance/sites-web`). La
 * fenêtre d'une demande est posée ici : elle reste ouverte quand « Rouvrir »
 * ramène de « Traitées » à « À traiter ».
 */
export function Assistance({ onglet }: { onglet: OngletAssistance }) {
  const { t } = useTranslation('admin-assistance')
  const { toutes, aTraiter, traitees } = useAssistance()
  const navigate = useNavigate()
  const [ouverteId, setOuverteId] = useState<string | null>(null)
  const ouverte = toutes.find((d) => d.id === ouverteId)

  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('fil')}
            </ElementFil>
            <ElementFil to="/admin/assistance/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
            {onglet !== 'a-traiter' && (
              <ElementFil to="/admin/assistance/{-$onglet}" params={{ onglet }} activeOptions={{ exact: true }}>
                {t(onglet === 'traitees' ? 'onglets.traitees' : 'onglets.sitesWeb')}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        onglets={
          <OngletsPage>
            <OngletLien to="/admin/assistance/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('onglets.aTraiter', { count: aTraiter.length })}
            </OngletLien>
            <OngletLien to="/admin/assistance/{-$onglet}" params={{ onglet: 'traitees' }} activeOptions={{ exact: true }}>
              {t('onglets.traitees')}
            </OngletLien>
            <OngletLien to="/admin/assistance/{-$onglet}" params={{ onglet: 'sites-web' }} activeOptions={{ exact: true }}>
              {t('onglets.sitesWeb')}
            </OngletLien>
          </OngletsPage>
        }
      />
      {onglet === 'a-traiter' && <ListeDemandes key="a-traiter" lignes={aTraiter} traitees={false} onOuvrir={setOuverteId} />}
      {onglet === 'traitees' && <ListeDemandes key="traitees" lignes={traitees} traitees onOuvrir={setOuverteId} />}
      {onglet === 'sites-web' && <SitesWeb onOuvrir={setOuverteId} />}
      {ouverte && (
        <FenetreDemande
          key={ouverte.id}
          demande={ouverte}
          ouverte
          onOpenChange={(o) => !o && setOuverteId(null)}
          onRouverte={() => void navigate({ to: '/admin/assistance/{-$onglet}', params: { onglet: undefined } })}
        />
      )}
    </>
  )
}
