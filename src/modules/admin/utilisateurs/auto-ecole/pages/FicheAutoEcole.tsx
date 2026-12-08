import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { APERCU_ADMIN } from '@/app/layouts/admin/navigation'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { num } from '@/shared/utils/format'
import { BoutonStatutCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { BadgeStatut, CarteHistorique, HautEtablissement } from '@/modules/admin/utilisateurs/components/Blocs'
import { CompteIntrouvable, SqueletteFiche } from '@/modules/admin/utilisateurs/components/Etats'
import { ContenusEtablissement, SignalementsEtablissement, StatistiquesEtablissement, type Tuile } from '@/modules/admin/utilisateurs/components/OngletsEtablissement'
import { useSanction } from '@/modules/admin/utilisateurs/hooks/useSanction'
import { useTexteMedias } from '@/modules/admin/utilisateurs/hooks/useTypeContenu'
import { lienPublic } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { InfosAutoEcole } from '@/modules/admin/utilisateurs/auto-ecole/components/InfosAutoEcole'
import { AvisEtablissementAdmin, DocumentsEtablissement, PermisAutoEcole, PlanningAutoEcole } from '@/modules/admin/utilisateurs/components/OngletsEcoleAdmin'
import { useCollection } from '@/data'
import { useFicheAutoEcole } from '@/modules/admin/utilisateurs/auto-ecole/hooks/useFicheAutoEcole'
import { Lien } from '@/shared/ui/Lien'
import { saveSession } from '@/shared/utils/storage'

/** 6. Fiche d'une auto-école (planches « AdminAutoEcole… ») : informations, statistiques, contenus, signalements, historique. */
export function FicheAutoEcole() {
  return (
    <ChargementDonnees fallback={<SqueletteFiche />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('admin-utilisateurs')
  const { id, onglet } = useParams({ strict: false })
  const f = useFicheAutoEcole(id)
  const etablissements = useCollection('etablissements')
  const sanction = useSanction()
  const medias = useTexteMedias()
  if (!f) return <CompteIntrouvable />
  const { a, suivi, nomCourt } = f
  // Sa ligne d'établissement (accords, NIU, badge) pour l'onglet Documents.
  const ligne = etablissements.find((x) => x.id === a.id)
  const aTraiter = suivi.signalements.filter((s) => s.statut === 'a-traiter').length
  const codes = f.permis.map((p) => p.id).join(', ')
  const nbContenus = f.permis.length + f.photos.length + f.videos.length
  const lien = lienPublic(APERCU_ADMIN, { type: 'Auto-école', id: a.id })
  const note = f.avis.note === undefined ? t('note.aucune') : t('note.sur5', { note: num(f.avis.note) })
  const nomsOnglets = { documents: t('fiche.onglets.documents'), permis: t('fiche.onglets.permis'), planning: t('fiche.onglets.planning'), avis: t('fiche.onglets.avis'), statistiques: t('fiche.onglets.statistiques'), contenus: t('fiche.onglets.contenus'), signalements: t('fiche.onglets.signalements'), historique: t('fiche.onglets.historique') }

  const tuilesInfos: Tuile[] = [
    { cle: 'permis', nom: t('fiche.tuiles.permis'), valeur: num(f.permis.length), detail: codes },
    { cle: 'avis', nom: t('fiche.tuiles.avis'), valeur: num(f.avis.total), detail: f.avis.note === undefined ? t('note.aucune') : t('note.etoile', { note: num(f.avis.note) }) },
    { cle: 'signalements', nom: t('fiche.tuiles.signalements'), valeur: num(suivi.signalements.length), detail: t('fiche.tuiles.aTraiter', { count: aTraiter }) },
  ]
  const tuilesStats: Tuile[] = [
    { cle: 'note', nom: t('fiche.tuiles.note'), valeur: note, detail: f.avis.total ? t('fiche.tuiles.detailNoteAuto', { count: f.avis.total }) : undefined },
    { cle: 'permis', nom: t('fiche.tuiles.permis'), valeur: num(f.permis.length), detail: codes },
  ]
  const tuilesContenus: Tuile[] = [
    { cle: 'permis', nom: t('fiche.tuiles.permis'), valeur: num(f.permis.length), detail: codes },
    { cle: 'medias', nom: t('fiche.tuiles.medias'), valeur: num(f.photos.length + f.videos.length), detail: medias(f.photos.length, f.videos.length) },
    { cle: 'tarifs', nom: t('fiche.tuiles.tarifs'), valeur: num(f.permis.length), detail: t('fiche.tuiles.unParPermis') },
  ]

  return (
    <>
      <EntetePage
        haut={
          <HautEtablissement
            nom={a.nom}
            couverture={a.image}
            logo={a.logo}
            badges={
              <>
                <Badge variant="blue">{t('types.court.autoEcole')}</Badge>
                <Badge variant="green">{t('fiche.agreee')}</Badge>
                <BadgeStatut statut={suivi.statut} />
              </>
            }
            ligne={t('fiche.ligne', { ville: a.ville, quartier: a.quartier, region: a.region })}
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
            <ElementFil to="/admin/utilisateurs/{-$onglet}" params={{ onglet: 'auto-ecoles' }} activeOptions={{ exact: true }}>
              {t('onglets.autoEcoles')}
            </ElementFil>
            <ElementFil to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: undefined }} activeOptions={{ exact: true }}>
              {nomCourt}
            </ElementFil>
            {onglet && (
              <ElementFil to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet }} activeOptions={{ exact: true }}>
                {nomsOnglets[onglet as keyof typeof nomsOnglets]}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={a.nom}
        sousTitre={t('fiche.sousTitreEtablissement')}
        actions={
          <>
            <Button asChild variant="secondary" className="flex-[1_1_100%] md:flex-none">
              {/* Dans la même page, comme l'aperçu d'une école ; « Retour à l'administration » ramène ici. */}
              <Lien to={lien} onClick={() => saveSession('retour-admin', window.location.pathname)}>
                {t('actions.pagePublique')}
              </Lien>
            </Button>
            <BoutonStatutCompte cible={{ type: 'auto-ecole', id: a.id, nom: a.nom, nomCourt }} statut={suivi.statut} />
          </>
        }
        onglets={
          <OngletsPage>
            <OngletLien to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: undefined }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.infos')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: 'documents' }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.documents')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: 'permis' }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.permis')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: 'planning' }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.planning')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: 'contenus' }} activeOptions={{ exact: true }}>
              {t('onglets.avecNombre', { nom: nomsOnglets.contenus, nombre: num(nbContenus) })}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: 'avis' }} activeOptions={{ exact: true }}>
              {t('onglets.avecNombre', { nom: t('fiche.onglets.avis'), nombre: num(f.avis.total) })}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: 'statistiques' }} activeOptions={{ exact: true }}>
              {nomsOnglets.statistiques}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: 'signalements' }} activeOptions={{ exact: true }}>
              {t('onglets.avecNombre', { nom: nomsOnglets.signalements, nombre: num(suivi.signalements.length) })}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id, onglet: 'historique' }} activeOptions={{ exact: true }}>
              {nomsOnglets.historique}
            </OngletLien>
          </OngletsPage>
        }
      />
      {onglet === undefined && <InfosAutoEcole f={f} tuiles={tuilesInfos} />}
      {onglet === 'documents' && ligne && <DocumentsEtablissement e={ligne} />}
      {onglet === 'permis' && <PermisAutoEcole permis={a.permis} tarifs={a.tarifs} />}
      {onglet === 'planning' && <PlanningAutoEcole id={a.id} />}
      {onglet === 'avis' && <AvisEtablissementAdmin id={a.id} autoEcole />}
      {onglet === 'statistiques' && <StatistiquesEtablissement tuiles={tuilesStats} />}
      {onglet === 'contenus' && <ContenusEtablissement tuiles={tuilesContenus} contenus={suivi.contenus} />}
      {onglet === 'signalements' && <SignalementsEtablissement signalements={suivi.signalements} />}
      {onglet === 'historique' && <CarteHistorique evenements={sanction.historique(suivi.sanction, suivi.historique)} />}
    </>
  )
}
