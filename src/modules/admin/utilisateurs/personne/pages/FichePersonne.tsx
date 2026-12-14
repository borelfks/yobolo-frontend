import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { Badge } from '@/shared/shadcn/badge'
import { BoutonStatutCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { BadgeStatut, HautCompte } from '@/modules/admin/utilisateurs/components/Blocs'
import { CompteIntrouvable, SqueletteFiche } from '@/modules/admin/utilisateurs/components/Etats'
import { ActivitePersonne, HistoriquePersonne, InfosPersonne } from '@/modules/admin/utilisateurs/personne/components/OngletsPersonne'
import { useFichePersonne } from '@/modules/admin/utilisateurs/personne/hooks/useFichePersonne'
import { CandidaturesPersonne, ProfilProPersonne } from '@/modules/admin/utilisateurs/personne/components/EmploiPersonne'
import { formaterDate } from '@/shared/utils/dates'

/** 4. Fiche d'une personne physique (planches « AdminPersonne… ») : informations, activité, profil professionnel (à valider), candidatures, historique. */
export function FichePersonne() {
  return (
    <ChargementDonnees fallback={<SqueletteFiche />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('admin-utilisateurs')
  const { id, onglet } = useParams({ strict: false })
  const f = useFichePersonne(id)
  if (!f) return <CompteIntrouvable />
  const p = f.personne
  const lieu = [p.ville, f.compte?.quartier].filter(Boolean).join(', ')
  const noms = { activite: t('personne.onglets.activite'), 'profil-pro': t('personne.onglets.profilPro'), candidatures: t('personne.onglets.candidatures'), historique: t('personne.onglets.historique') } as Record<string, string>
  const nomOnglet = onglet ? noms[onglet] : undefined

  return (
    <>
      <EntetePage
        haut={
          <HautCompte
            nom={p.nom}
            photo={f.compte?.avatar}
            civilite={f.compte?.civilite}
            badges={
              <>
                <Badge variant="blue">{t('personne.badge')}</Badge>
                <BadgeStatut statut={p.statut} />
              </>
            }
            ligne={t('personne.ligne', { lieu, date: formaterDate(p.inscritLe, 'abregee') })}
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
            <ElementFil to="/admin/utilisateurs/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('onglets.personnes')}
            </ElementFil>
            <ElementFil to="/admin/utilisateurs/personnes/$id/{-$onglet}" params={{ id, onglet: undefined }} activeOptions={{ exact: true }}>
              {p.nom}
            </ElementFil>
            {nomOnglet && (
              <ElementFil to="/admin/utilisateurs/personnes/$id/{-$onglet}" params={{ id, onglet }} activeOptions={{ exact: true }}>
                {nomOnglet}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={p.nom}
        sousTitre={t('personne.sousTitre')}
        actions={<BoutonStatutCompte cible={{ type: 'personne', id: p.id, nom: p.nom }} statut={p.statut} />}
        onglets={
          <OngletsPage>
            <OngletLien to="/admin/utilisateurs/personnes/$id/{-$onglet}" params={{ id, onglet: undefined }} activeOptions={{ exact: true }}>
              {t('personne.onglets.infos')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/personnes/$id/{-$onglet}" params={{ id, onglet: 'activite' }} activeOptions={{ exact: true }}>
              {t('personne.onglets.activite')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/personnes/$id/{-$onglet}" params={{ id, onglet: 'profil-pro' }} activeOptions={{ exact: true }}>
              {t('personne.onglets.profilPro')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/personnes/$id/{-$onglet}" params={{ id, onglet: 'candidatures' }} activeOptions={{ exact: true }}>
              {t('personne.onglets.candidatures')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/personnes/$id/{-$onglet}" params={{ id, onglet: 'historique' }} activeOptions={{ exact: true }}>
              {t('personne.onglets.historique')}
            </OngletLien>
          </OngletsPage>
        }
      />
      {onglet === undefined && <InfosPersonne f={f} />}
      {onglet === 'activite' && <ActivitePersonne f={f} />}
      {onglet === 'profil-pro' && <ProfilProPersonne compteId={p.id} nom={p.nom} />}
      {onglet === 'candidatures' && <CandidaturesPersonne compteId={p.id} />}
      {onglet === 'historique' && <HistoriquePersonne f={f} />}
    </>
  )
}
