import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { parseISO } from 'date-fns'
import { BadgeEntreprise } from '@/shared/blocs/BadgesEmploi'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { Badge } from '@/shared/shadcn/badge'
import { formaterDate } from '@/shared/utils/dates'
import { num } from '@/shared/utils/format'
import { BoutonStatutCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { BadgeStatut, CarteHistorique, HautEtablissement, type EvenementHistorique } from '@/modules/admin/utilisateurs/components/Blocs'
import { CompteIntrouvable, SqueletteFiche } from '@/modules/admin/utilisateurs/components/Etats'
import type { Tuile } from '@/modules/admin/utilisateurs/components/OngletsEtablissement'
import { useSanction } from '@/modules/admin/utilisateurs/hooks/useSanction'
import { InfosEntreprise } from '@/modules/admin/utilisateurs/entreprise/components/InfosEntreprise'
import { DocumentsEntreprise } from '@/modules/admin/utilisateurs/entreprise/components/DocumentsEntreprise'
import { CandidaturesDeLEntreprise, OffresDeLEntreprise } from '@/modules/admin/utilisateurs/entreprise/components/OngletsEntreprise'
import { BoutonsValidation } from '@/modules/admin/utilisateurs/entreprise/components/ValidationEntreprise'
import { useFicheEntreprise } from '@/modules/admin/utilisateurs/entreprise/hooks/useFicheEntreprise'

/**
 * Fiche d'une entreprise (comme celles d'une école et d'une personne) :
 * informations et documents, offres, candidatures, historique ; dans
 * l'en-tête, la validation par YIBOLO et la suspension du compte.
 */
export function FicheEntreprise() {
  return (
    <ChargementDonnees fallback={<SqueletteFiche />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('admin-utilisateurs')
  const { id, onglet } = useParams({ strict: false }) as { id?: string; onglet?: string }
  const f = useFicheEntreprise(id)
  const sanction = useSanction()
  if (!f) return <CompteIntrouvable />
  const { e, suivi } = f
  const nomCourt = e.sigle || e.nom
  const enLigne = f.offres.filter((o) => o.etat !== 'fermee').length
  const nouvelles = f.candidatures.filter((c) => c.statut === 'nouvelle').length
  const retenues = f.candidatures.filter((c) => c.statut === 'recrutee').length
  const date = (iso?: string) => (iso ? formaterDate(parseISO(iso), 'abregee') : '')
  const nomsOnglets = { documents: t('fiche.onglets.documents'), offres: t('entreprise.onglets.offres'), candidatures: t('entreprise.onglets.candidatures'), historique: t('fiche.onglets.historique') }

  const tuiles: Tuile[] = [
    { cle: 'offres', nom: t('entreprise.tuiles.offres'), valeur: num(f.offres.length), detail: t('entreprise.tuiles.enLigne', { count: enLigne }) },
    { cle: 'candidatures', nom: t('entreprise.tuiles.candidatures'), valeur: num(f.candidatures.length), detail: t('entreprise.tuiles.nouvelles', { count: nouvelles }) },
    { cle: 'retenues', nom: t('entreprise.tuiles.retenues'), valeur: num(retenues), detail: t('entreprise.tuiles.surCandidatures', { count: f.candidatures.length }) },
  ]
  // L'historique : la sanction en cours, ce qui est noté sur le compte, puis la décision de YIBOLO et l'inscription.
  const evenements: EvenementHistorique[] = [
    ...(e.statut !== 'En attente' && e.decideeLe
      ? [
          {
            id: 'decision',
            icone: e.statut === 'Validée' ? 'ok' : 'alerte',
            titre: e.statut === 'Validée' ? t('entreprise.historique.validee') : t('entreprise.historique.refusee'),
            detail: [date(e.decideeLe), e.decideePar ? t('historique.par', { qui: e.decideePar }) : '', e.statut === 'Refusée' ? e.motifRefus : ''].filter(Boolean).join(' · '),
          },
        ]
      : []),
    { id: 'inscription', icone: 'doc', titre: t('entreprise.historique.inscrite'), detail: date(e.le) },
  ]
  const lien = (o?: string) => ({ to: '/admin/utilisateurs/entreprises/$id/{-$onglet}', params: { id, onglet: o }, activeOptions: { exact: true } }) as const

  return (
    <>
      <EntetePage
        haut={
          <HautEtablissement
            nom={e.nom}
            logo={e.logo}
            entreprise
            couverture={e.banniere}
            badges={
              <>
                <Badge variant="blue">{t('entreprise.type')}</Badge>
                <BadgeEntreprise statut={e.statut} />
                <BadgeStatut statut={suivi.statut} />
              </>
            }
            ligne={[f.domaine, t('fiche.ligne', { ville: e.ville, quartier: e.quartier, region: e.region })].filter(Boolean).join(' · ')}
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
            <ElementFil to="/admin/utilisateurs/{-$onglet}" params={{ onglet: 'entreprises' }} activeOptions={{ exact: true }}>
              {t('onglets.entreprises')}
            </ElementFil>
            <ElementFil {...lien(undefined)}>{nomCourt}</ElementFil>
            {onglet && <ElementFil {...lien(onglet)}>{nomsOnglets[onglet as keyof typeof nomsOnglets]}</ElementFil>}
          </FilAriane>
        }
        titre={e.nom}
        sousTitre={t('entreprise.sousTitre')}
        actions={
          <>
            <BoutonsValidation entreprise={e} />
            <BoutonStatutCompte cible={{ type: 'entreprise', id: e.id, nom: e.nom, nomCourt }} statut={suivi.statut} />
          </>
        }
        onglets={
          <OngletsPage>
            <OngletLien {...lien(undefined)}>{t('fiche.onglets.infos')}</OngletLien>
            <OngletLien {...lien('documents')}>{nomsOnglets.documents}</OngletLien>
            <OngletLien {...lien('offres')}>{t('onglets.avecNombre', { nom: nomsOnglets.offres, nombre: num(f.offres.length) })}</OngletLien>
            <OngletLien {...lien('candidatures')}>{t('onglets.avecNombre', { nom: nomsOnglets.candidatures, nombre: num(f.candidatures.length) })}</OngletLien>
            <OngletLien {...lien('historique')}>{nomsOnglets.historique}</OngletLien>
          </OngletsPage>
        }
      />
      {onglet === undefined && <InfosEntreprise f={f} tuiles={tuiles} />}
      {onglet === 'documents' && <DocumentsEntreprise e={f.e} />}
      {onglet === 'offres' && <OffresDeLEntreprise offres={f.offres} />}
      {onglet === 'candidatures' && <CandidaturesDeLEntreprise candidatures={f.candidatures} />}
      {onglet === 'historique' && <CarteHistorique evenements={sanction.historique(suivi.sanction, suivi.historique, evenements)} />}
    </>
  )
}
