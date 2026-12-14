import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { parseISO } from 'date-fns'
import { BadgeConsultant } from '@/shared/blocs/BadgesConsultation'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { Badge } from '@/shared/shadcn/badge'
import { statutConsultant } from '@/shared/utils/consultation'
import { formaterDate } from '@/shared/utils/dates'
import { num } from '@/shared/utils/format'
import { BoutonStatutCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { BadgeStatut, CarteHistorique, HautCompte, type EvenementHistorique } from '@/modules/admin/utilisateurs/components/Blocs'
import { CompteIntrouvable, SqueletteFiche } from '@/modules/admin/utilisateurs/components/Etats'
import { useSanction } from '@/modules/admin/utilisateurs/hooks/useSanction'
import { DocumentsConsultant } from '@/modules/admin/utilisateurs/consultant/components/DocumentsConsultant'
import { InfosConsultant, PublicationsConsultant } from '@/modules/admin/utilisateurs/consultant/components/OngletsConsultant'
import { ExpertisesConsultant, ServicesDuConsultant } from '@/modules/admin/utilisateurs/consultant/components/ConsultationConsultant'
import { CandidaturesPersonne } from '@/modules/admin/utilisateurs/personne/components/EmploiPersonne'
import { BoutonsValidationConsultant } from '@/modules/admin/utilisateurs/consultant/components/ValidationConsultant'
import { useFicheConsultant } from '@/modules/admin/utilisateurs/consultant/hooks/useFicheConsultant'

/**
 * 7. Fiche d'un consultant (planches « AdminConsultant… ») : informations,
 * documents (justificatifs d'un consultant inscrit, à vérifier : Valider /
 * Refuser dans l'en-tête), publications, candidatures aux offres d'emploi
 * (comme une personne, demande du 2026-12-08), historique.
 */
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
  const inscrit = !!x.compteId
  const statut = statutConsultant(x)
  const nomOnglet = onglet === 'documents' ? t('fiche.onglets.documents') : onglet === 'expertises' ? t('consultant.onglets.expertises') : onglet === 'services' ? t('consultant.onglets.services') : onglet === 'publications' ? t('consultant.onglets.publications') : onglet === 'candidatures' ? t('personne.onglets.candidatures') : onglet === 'historique' ? t('fiche.onglets.historique') : undefined
  const date = (iso?: string) => (iso ? formaterDate(parseISO(iso), 'abregee') : '')
  // L'historique d'un consultant inscrit : la décision de YIBOLO, puis l'inscription.
  const evenements: EvenementHistorique[] = inscrit
    ? [
        ...(statut !== 'En attente' && x.decideeLe
          ? [
              {
                id: 'decision',
                icone: statut === 'Validé' ? 'ok' : 'alerte',
                titre: statut === 'Validé' ? t('consultant.historique.valide') : t('consultant.historique.refuse'),
                detail: [date(x.decideeLe), x.decideePar ? t('historique.par', { qui: x.decideePar }) : '', statut === 'Refusé' ? x.motifRefus : ''].filter(Boolean).join(' · '),
              } satisfies EvenementHistorique,
            ]
          : []),
        { id: 'inscription', icone: 'doc', titre: t('consultant.historique.inscrit'), detail: date(x.le) },
      ]
    : []

  return (
    <>
      <EntetePage
        haut={
          <HautCompte
            nom={x.nom}
            photo={x.photo}
            civilite={x.civilite}
            badges={
              <>
                <Badge variant="blue">{t('consultant.badge')}</Badge>
                {inscrit && <BadgeConsultant statut={statut} />}
                {f.domaine && <Badge variant="gray">{f.domaine}</Badge>}
                <BadgeStatut statut={f.statut} />
              </>
            }
            ligne={inscrit ? t('consultant.ligneInscrit', { ville: x.ville, date: date(x.le) }) : t('consultant.ligne', { ville: x.ville })}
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
        actions={
          <>
            {inscrit && <BoutonsValidationConsultant x={x} />}
            <BoutonStatutCompte cible={{ type: 'consultant', id: x.id, nom: x.nom }} statut={f.statut} />
          </>
        }
        onglets={
          <OngletsPage>
            <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: undefined }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.infos')}
            </OngletLien>
            {inscrit && (
              <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: 'documents' }} activeOptions={{ exact: true }}>
                {t('fiche.onglets.documents')}
              </OngletLien>
            )}
            {inscrit && (
              <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: 'expertises' }} activeOptions={{ exact: true }}>
                {t('consultant.onglets.expertises')}
              </OngletLien>
            )}
            <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: 'services' }} activeOptions={{ exact: true }}>
              {t('consultant.onglets.services')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: 'publications' }} activeOptions={{ exact: true }}>
              {t('onglets.avecNombre', { nom: t('consultant.onglets.publications'), nombre: num(f.publications.length) })}
            </OngletLien>
            {inscrit && (
              <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: 'candidatures' }} activeOptions={{ exact: true }}>
                {t('personne.onglets.candidatures')}
              </OngletLien>
            )}
            <OngletLien to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id, onglet: 'historique' }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.historique')}
            </OngletLien>
          </OngletsPage>
        }
      />
      {onglet === undefined && <InfosConsultant f={f} />}
      {onglet === 'documents' && <DocumentsConsultant x={x} />}
      {onglet === 'expertises' && <ExpertisesConsultant x={x} />}
      {onglet === 'services' && <ServicesDuConsultant x={x} />}
      {onglet === 'publications' && <PublicationsConsultant f={f} />}
      {onglet === 'candidatures' && x.compteId && <CandidaturesPersonne compteId={x.compteId} />}
      {onglet === 'historique' && <CarteHistorique evenements={sanction.historique(f.sanction, f.historique, evenements)} />}
    </>
  )
}
