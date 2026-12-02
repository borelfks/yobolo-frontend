import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { Badge } from '@/shared/shadcn/badge'
import { num } from '@/shared/utils/format'
import { BoutonStatutCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { BadgeStatut, CarteHistorique, HautCompte } from '@/modules/admin/utilisateurs/components/Blocs'
import { CompteIntrouvable, SqueletteFiche } from '@/modules/admin/utilisateurs/components/Etats'
import { useSanction } from '@/modules/admin/utilisateurs/hooks/useSanction'
import { InfosConsultant, PublicationsConsultant } from '@/modules/admin/utilisateurs/consultant/components/OngletsConsultant'
import { useFicheConsultant } from '@/modules/admin/utilisateurs/consultant/hooks/useFicheConsultant'

/** 7. Fiche d'un consultant (planches « AdminConsultant… ») : informations, publications, historique. */
export function FicheConsultant() {
  return (
    <ChargementDonnees fallback={<SqueletteFiche />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('admin-utilisateurs')
  const { id, onglet } = useParams({ strict: false })
  const f = useFicheConsultant(id)
  const sanction = useSanction()
  if (!f) return <CompteIntrouvable />
  const { x } = f
  const nomOnglet = onglet === 'publications' ? t('consultant.onglets.publications') : onglet === 'historique' ? t('fiche.onglets.historique') : undefined

  return (
    <>
      <EntetePage
        haut={
          <HautCompte
            nom={x.nom}
            photo={x.photo}
            badges={
              <>
                <Badge variant="blue">{t('consultant.badge')}</Badge>
                {f.domaine && <Badge variant="gray">{f.domaine}</Badge>}
                <BadgeStatut statut={f.statut} />
              </>
            }
            ligne={t('consultant.ligne', { ville: x.ville })}
          />
        }
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('administration')}
            </ElementFil>
            <ElementFil to="/admin/utilisateurs/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
            <ElementFil to="/admin/utilisateurs/{-$onglet}" params={{ onglet: 'consultants' }} activeOptions={{ exact: true }}>
              {t('onglets.consultants')}
            </ElementFil>
            <ElementFil to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: undefined }} activeOptions={{ exact: true }}>
              {x.nom}
            </ElementFil>
            {nomOnglet && (
              <ElementFil to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet }} activeOptions={{ exact: true }}>
                {nomOnglet}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={x.nom}
        sousTitre={t('consultant.sousTitre')}
        actions={<BoutonStatutCompte cible={{ type: 'consultant', id: x.id, nom: x.nom }} statut={f.statut} />}
        onglets={
          <OngletsPage>
            <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: undefined }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.infos')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: 'publications' }} activeOptions={{ exact: true }}>
              {t('onglets.avecNombre', { nom: t('consultant.onglets.publications'), nombre: num(f.publications.length) })}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: 'historique' }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.historique')}
            </OngletLien>
          </OngletsPage>
        }
      />
      {onglet === undefined && <InfosConsultant f={f} />}
      {onglet === 'publications' && <PublicationsConsultant f={f} />}
      {onglet === 'historique' && <CarteHistorique evenements={sanction.historique(f.sanction, f.historique)} />}
    </>
  )
}
