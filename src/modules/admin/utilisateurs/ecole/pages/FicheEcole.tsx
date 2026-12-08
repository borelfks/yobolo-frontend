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
import { useDetailPubliees, useTexteMedias } from '@/modules/admin/utilisateurs/hooks/useTypeContenu'
import { CLE_TYPE, lienPublic } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { InfosEcole } from '@/modules/admin/utilisateurs/ecole/components/InfosEcole'
import { AvisEtablissementAdmin, DocumentsEtablissement, EquipeEtablissement, FormationsEtablissement } from '@/modules/admin/utilisateurs/components/OngletsEcoleAdmin'
import { useFicheEcole } from '@/modules/admin/utilisateurs/ecole/hooks/useFicheEcole'
import { Lien } from '@/shared/ui/Lien'
import { saveSession } from '@/shared/utils/storage'

/** 5. Fiche d'une école (planches « AdminEcole… ») : informations, documents (badge), formations, contenus, avis, équipe, statistiques, signalements, historique. */
export function FicheEcole() {
  return (
    <ChargementDonnees fallback={<SqueletteFiche />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('admin-utilisateurs')
  const { id, onglet } = useParams({ strict: false })
  const f = useFicheEcole(id)
  const sanction = useSanction()
  const medias = useTexteMedias()
  const brouillons = useDetailPubliees()
  if (!f) return <CompteIntrouvable />
  const { e, suivi } = f
  const nomCourt = e.sigle || e.nom
  const aTraiter = suivi.signalements.filter((s) => s.statut === 'a-traiter').length
  const nbContenus = f.formations.total + f.actualites.total + f.photos.length + f.videos.length
  const lien = lienPublic(APERCU_ADMIN, e)
  const note = f.avis.note === undefined ? t('note.aucune') : t('note.sur5', { note: num(f.avis.note) })
  // Un centre linguistique : ses formations sont des « Cours ».
  const nomFormations = e.type === 'Centre linguistique' ? t('fiche.onglets.cours') : t('fiche.onglets.formations')
  const nomsOnglets = { documents: t('fiche.onglets.documents'), formations: nomFormations, avis: t('fiche.onglets.avis'), equipe: t('fiche.onglets.equipe'), statistiques: t('fiche.onglets.statistiques'), contenus: t('fiche.onglets.contenus'), signalements: t('fiche.onglets.signalements'), historique: t('fiche.onglets.historique') }
  const nbFormations = f.formations.total

  const tuilesInfos: Tuile[] = [
    { cle: 'formations', nom: t('fiche.tuiles.formations'), valeur: num(f.formations.total), detail: brouillons(f.formations.total, f.formations.publiees) },
    { cle: 'avis', nom: t('fiche.tuiles.avis'), valeur: num(f.avis.total), detail: f.avis.note === undefined ? t('note.aucune') : t('note.etoile', { note: num(f.avis.note) }) },
    { cle: 'signalements', nom: t('fiche.tuiles.signalements'), valeur: num(suivi.signalements.length), detail: t('fiche.tuiles.aTraiter', { count: aTraiter }) },
  ]
  const tuilesStats: Tuile[] = [
    { cle: 'note', nom: t('fiche.tuiles.note'), valeur: note, detail: f.avis.total ? t('fiche.tuiles.detailNote', { count: f.avis.total, sans: f.avis.sansReponse }) : undefined },
    { cle: 'sansReponse', nom: t('fiche.tuiles.sansReponse'), valeur: num(f.avis.sansReponse), detail: t('fiche.tuiles.surAvis', { count: f.avis.total }) },
  ]
  const tuilesContenus: Tuile[] = [
    { cle: 'formations', nom: t('fiche.tuiles.formations'), valeur: num(f.formations.total), detail: brouillons(f.formations.total, f.formations.publiees) },
    { cle: 'actualites', nom: t('fiche.tuiles.actualites'), valeur: num(f.actualites.total), detail: brouillons(f.actualites.total, f.actualites.publiees) },
    { cle: 'medias', nom: t('fiche.tuiles.medias'), valeur: num(f.photos.length + f.videos.length), detail: medias(f.photos.length, f.videos.length) },
  ]

  return (
    <>
      <EntetePage
        haut={
          <HautEtablissement
            nom={e.nom}
            couverture={e.couverture ?? e.photoFiche ?? e.image}
            logo={e.logo ?? e.vignette}
            badges={
              <>
                <Badge variant="blue">{t(`types.court.${CLE_TYPE[e.type]}`)}</Badge>
                {!e.badgeRetire && <Badge variant="green">{t('fiche.verifie')}</Badge>}
                <BadgeStatut statut={suivi.statut} />
              </>
            }
            ligne={t('fiche.ligne', { ville: e.ville, quartier: e.quartier, region: e.region })}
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
            <ElementFil to="/admin/utilisateurs/{-$onglet}" params={{ onglet: 'ecoles' }} activeOptions={{ exact: true }}>
              {t('onglets.ecoles')}
            </ElementFil>
            <ElementFil to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: undefined }} activeOptions={{ exact: true }}>
              {nomCourt}
            </ElementFil>
            {onglet && (
              <ElementFil to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet }} activeOptions={{ exact: true }}>
                {nomsOnglets[onglet as keyof typeof nomsOnglets]}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={e.nom}
        sousTitre={t('fiche.sousTitreEtablissement')}
        actions={
          <>
            <Button asChild variant="secondary" className="flex-[1_1_100%] md:flex-none">
              {/* Dans la même page, comme l'aperçu d'une école ; « Retour à l'administration » ramène ici. */}
              <Lien to={lien} onClick={() => saveSession('retour-admin', window.location.pathname)}>
                {t('actions.pagePublique')}
              </Lien>
            </Button>
            <BoutonStatutCompte cible={{ type: 'ecole', id: e.id, nom: e.nom, nomCourt }} statut={suivi.statut} />
          </>
        }
        onglets={
          <OngletsPage>
            <OngletLien to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: undefined }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.infos')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: 'documents' }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.documents')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: 'formations' }} activeOptions={{ exact: true }}>
              {t('onglets.avecNombre', { nom: nomFormations, nombre: num(nbFormations) })}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: 'contenus' }} activeOptions={{ exact: true }}>
              {t('onglets.avecNombre', { nom: nomsOnglets.contenus, nombre: num(nbContenus) })}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: 'avis' }} activeOptions={{ exact: true }}>
              {t('onglets.avecNombre', { nom: t('fiche.onglets.avis'), nombre: num(f.avis.total) })}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: 'equipe' }} activeOptions={{ exact: true }}>
              {t('fiche.onglets.equipe')}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: 'statistiques' }} activeOptions={{ exact: true }}>
              {nomsOnglets.statistiques}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: 'signalements' }} activeOptions={{ exact: true }}>
              {t('onglets.avecNombre', { nom: nomsOnglets.signalements, nombre: num(suivi.signalements.length) })}
            </OngletLien>
            <OngletLien to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id, onglet: 'historique' }} activeOptions={{ exact: true }}>
              {nomsOnglets.historique}
            </OngletLien>
          </OngletsPage>
        }
      />
      {onglet === undefined && <InfosEcole f={f} tuiles={tuilesInfos} />}
      {onglet === 'documents' && <DocumentsEtablissement e={e} />}
      {onglet === 'formations' && <FormationsEtablissement e={e} lienFormation={(fid) => `${APERCU_ADMIN}/ecoles/formations/${fid}`} />}
      {onglet === 'avis' && <AvisEtablissementAdmin id={e.id} />}
      {onglet === 'equipe' && <EquipeEtablissement e={e} />}
      {onglet === 'statistiques' && <StatistiquesEtablissement tuiles={tuilesStats} />}
      {onglet === 'contenus' && <ContenusEtablissement tuiles={tuilesContenus} contenus={suivi.contenus} />}
      {onglet === 'signalements' && <SignalementsEtablissement signalements={suivi.signalements} />}
      {onglet === 'historique' && <CarteHistorique evenements={sanction.historique(suivi.sanction, suivi.historique)} />}
    </>
  )
}
