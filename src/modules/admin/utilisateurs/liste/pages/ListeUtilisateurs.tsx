import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { SkeletonPageHeader, SkeletonStats, SkeletonTable, SkeletonZone } from '@/shared/blocs/Squelettes'
import { Button } from '@/shared/shadcn/button'
import { num } from '@/shared/utils/format'
import { AUJOURDHUI } from '@/shared/utils/periodes'
import { useListeComptes } from '@/modules/admin/utilisateurs/hooks/useComptes'
import { useMoment } from '@/modules/admin/utilisateurs/hooks/useMoment'
import { CLE_TYPE, telechargerCsv, type OngletListe } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { ListeConsultants } from '@/modules/admin/utilisateurs/liste/components/ListeConsultants'
import { ListeEntreprises } from '@/modules/admin/utilisateurs/liste/components/ListeEntreprises'
import { ListeEcoles } from '@/modules/admin/utilisateurs/liste/components/ListeEtablissements'
import { ListePersonnes } from '@/modules/admin/utilisateurs/liste/components/ListePersonnes'
import { formaterDate } from '@/shared/utils/dates'
import { nomsDesDomaines } from '@/data/hooks'

/** 3. Utilisateurs (planches « AdminUtilisateurs… ») : tous les comptes, par type. */
export function ListeUtilisateurs() {
  return (
    <ChargementDonnees
      fallback={
        <SkeletonZone className="flex flex-col gap-4">
          <SkeletonPageHeader actions={1} />
          <SkeletonStats count={4} />
          <SkeletonTable rows={8} columns={5} />
        </SkeletonZone>
      }
    >
      <Contenu />
    </ChargementDonnees>
  )
}

/** Les onglets montrés (une auto-école est une école : « auto-ecoles » ouvre l'onglet Écoles sur la puce Auto-écoles). */
const CLES_ONGLETS: Record<Exclude<OngletListe, 'auto-ecoles'>, 'personnes' | 'ecoles' | 'consultants' | 'entreprises'> = {
  personnes: 'personnes',
  ecoles: 'ecoles',
  consultants: 'consultants',
  entreprises: 'entreprises',
}

function Contenu() {
  const { t } = useTranslation('admin-utilisateurs')
  const { onglet } = useParams({ strict: false })
  const autoEcoles = onglet === 'auto-ecoles'
  const actif: Exclude<OngletListe, 'auto-ecoles'> = onglet === 'ecoles' || autoEcoles ? 'ecoles' : onglet === 'consultants' || onglet === 'entreprises' ? onglet : 'personnes'
  const comptes = useListeComptes()
  const formations = useCollection('formations')
  const publications = useCollection('publications')
  const entreprises = useCollection('entreprises')
  const domaines = useCollection('domainesExpertise')
  const quand = useMoment()
  const moisEnCours = AUJOURDHUI.slice(0, 7)
  const ecoleIds = new Set(comptes.ecoles.map((e) => e.id))
  const formationsPubliees = formations.filter((f) => ecoleIds.has(f.etablissementId)).length
  const pubsExperts = publications.filter((p) => p.auteurType === 'expert')
  const publient = new Set(pubsExperts.filter((p) => p.statut === 'publiee' && p.publieeLe.startsWith(moisEnCours)).map((p) => p.auteurId)).size
  const nombres: Record<Exclude<OngletListe, 'auto-ecoles'>, number> = {
    personnes: comptes.personnes.length,
    ecoles: comptes.ecoles.length + comptes.autoEcoles.length,
    consultants: comptes.consultants.length,
    entreprises: entreprises.length,
  }
  const date = (d: string) => formaterDate(d, 'abregee')

  /** Exporte la liste de l'onglet ouvert (toutes les lignes, sans les filtres). */
  const exporter = () => {
    const statut = (s: 'Actif' | 'Suspendu') => t(`statut.${s}`)
    const lignes: Record<Exclude<OngletListe, 'auto-ecoles'>, string[][]> = {
      personnes: [
        [t('personnes.colonnes.personne'), t('csv.telephone'), t('personnes.colonnes.ville'), t('filtres.region'), t('personnes.colonnes.inscrite'), t('personnes.colonnes.statut'), t('personnes.colonnes.connexion')],
        ...comptes.personnes.map((p) => [p.nom, p.telephone, p.ville, p.region ?? '', date(p.inscritLe), statut(p.statut), quand(p.derniereActivite)]),
      ],
      ecoles: [
        [t('etablissements.colonnes.etablissement'), t('etablissements.colonnes.type'), t('csv.ville'), t('filtres.region'), t('etablissements.colonnes.formations'), t('etablissements.colonnes.note'), t('csv.avis'), t('etablissements.colonnes.statut')],
        ...comptes.ecoles.map((e) => [e.nom, t(`types.court.${CLE_TYPE[e.type]}`), e.ville, e.region, String(e.formations), e.note === undefined ? '' : String(e.note), String(e.avis), statut(e.statut)]),
        ...comptes.autoEcoles.map((e) => [e.nom, t('types.court.autoEcole'), e.ville, e.region, e.permis.join(', '), e.note === undefined ? '' : String(e.note), String(e.avis), statut(e.statut)]),
      ],
      consultants: [
        [t('consultants.colonnes.expert'), t('consultants.colonnes.domaine'), t('consultants.colonnes.ville'), t('consultants.colonnes.publications'), t('consultants.colonnes.statut')],
        ...comptes.consultants.map((x) => [x.nom, x.domaine, x.ville, String(x.publications), statut(x.statut)]),
      ],
      entreprises: [
        [t('entreprises.colonne'), t('entreprises.colonnes.domaine'), t('entreprises.colonnes.ville'), t('csv.telephone'), t('entreprises.colonnes.inscrite'), t('entreprises.colonnes.statut')],
        ...entreprises.map((e) => [e.nom, nomsDesDomaines(domaines, e.domaines).join(', '), e.ville, e.telephone, date(e.le), e.statut]),
      ],
    }
    telechargerCsv(`yibolo-${actif}-${AUJOURDHUI}.csv`, lignes[actif])
  }

  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('administration')}
            </ElementFil>
            <ElementFil to="/admin/utilisateurs/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
            {actif !== 'personnes' && (
              <ElementFil to="/admin/utilisateurs/{-$onglet}" params={{ onglet: actif }} activeOptions={{ exact: true }}>
                {t(`onglets.${CLES_ONGLETS[actif]}`)}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button variant="outline" className="flex-[1_1_100%] md:flex-none" onClick={exporter}>
            {t('exporter')}
          </Button>
        }
        onglets={
          <OngletsPage>
            {(Object.keys(CLES_ONGLETS) as Exclude<OngletListe, 'auto-ecoles'>[]).map((o) => (
              <OngletLien key={o} to="/admin/utilisateurs/{-$onglet}" params={{ onglet: o === 'personnes' ? undefined : o }} activeOptions={{ exact: true }}>
                {t('onglets.avecNombre', { nom: t(`onglets.${CLES_ONGLETS[o]}`), nombre: num(nombres[o]) })}
              </OngletLien>
            ))}
          </OngletsPage>
        }
      />
      {actif === 'personnes' && <ListePersonnes lignes={comptes.personnes} />}
      {actif === 'ecoles' && <ListeEcoles key={String(autoEcoles)} ecoles={comptes.ecoles} autoEcoles={comptes.autoEcoles} formationsPubliees={formationsPubliees} puceDeDepart={autoEcoles ? 'Auto-école' : 'tous'} />}
      {actif === 'consultants' && <ListeConsultants lignes={comptes.consultants} publient={publient} publications={pubsExperts.length} />}
      {actif === 'entreprises' && <ListeEntreprises />}
    </>
  )
}
