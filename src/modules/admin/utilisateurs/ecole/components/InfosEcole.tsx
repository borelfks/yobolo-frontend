import { useTranslation } from 'react-i18next'
import { Grille } from '@/shared/blocs/Cartes'
import { num } from '@/shared/utils/format'
import { SectionInfos } from '@/modules/admin/utilisateurs/components/Blocs'
import { CarteVisuels, TuilesChiffres, type Tuile } from '@/modules/admin/utilisateurs/components/OngletsEtablissement'
import { useSanction } from '@/modules/admin/utilisateurs/hooks/useSanction'
import { useDetailPubliees, useTexteMedias } from '@/modules/admin/utilisateurs/hooks/useTypeContenu'
import { CLE_TYPE } from '@/modules/admin/utilisateurs/utilisateursRegles'
import type { FicheEcoleDonnees } from '@/modules/admin/utilisateurs/ecole/hooks/useFicheEcole'

/** École › Informations : chiffres, ce qu'elle a saisi à l'inscription, sa page publique, l'état du compte, ses visuels. */
export function InfosEcole({ f, tuiles }: { f: FicheEcoleDonnees; tuiles: Tuile[] }) {
  const { t } = useTranslation('admin-utilisateurs')
  const sanction = useSanction()
  const medias = useTexteMedias()
  const { e, suivi } = f
  const nr = t('fiche.nonRenseigne')
  const detailPubliees = useDetailPubliees()
  const brouillons = (total: number, publiees: number) => `${num(total)} (${detailPubliees(total, publiees)})`

  return (
    <>
      <TuilesChiffres label={t('fiche.chiffres')} tuiles={tuiles} />
      <Grille colonnes="deux" className="items-start">
        <SectionInfos
          titre={t('ecole.infos.titre')}
          sous={t('ecole.infos.sous')}
          lignes={[
            { cle: 'type', libelle: t('ecole.infos.type'), valeur: t(`types.long.${CLE_TYPE[e.type]}`) },
            { cle: 'nom', libelle: t('ecole.infos.nom'), valeur: e.nom },
            { cle: 'sigle', libelle: t('ecole.infos.sigle'), valeur: e.sigle || nr },
            { cle: 'tel', libelle: t('ecole.infos.telephone'), valeur: e.telephone },
            { cle: 'email', libelle: t('ecole.infos.email'), valeur: e.email },
            { cle: 'region', libelle: t('ecole.infos.region'), valeur: e.region },
            { cle: 'dep', libelle: t('ecole.infos.departement'), valeur: suivi.departement ?? nr },
            { cle: 'arr', libelle: t('ecole.infos.arrondissement'), valeur: suivi.arrondissement ?? nr },
            { cle: 'quartier', libelle: t('ecole.infos.quartier'), valeur: e.quartier },
            { cle: 'adresse', libelle: t('ecole.infos.adresse'), valeur: e.adresse ?? nr },
          ]}
        />
        <div className="flex flex-col gap-2 md:gap-4">
          <SectionInfos titre={t('ecole.documents.titre')} sous={t('ecole.documents.sous')} lignes={[{ cle: 'niu', libelle: t('ecole.documents.niu'), valeur: e.niu ?? nr }]} />
          <SectionInfos
            titre={t('reglages.titre')}
            sous={t('reglages.sous')}
            lignes={[
              { cle: 'statut', libelle: t('reglages.statut'), valeur: t(`statut.${suivi.statut}`) },
              { cle: 'compte', libelle: t('reglages.compte'), valeur: suivi.compte?.identifiant ?? nr },
              { cle: 'sanctions', libelle: t('reglages.sanctions'), valeur: sanction.texte(suivi.sanction) },
            ]}
          />
        </div>
        <SectionInfos
          titre={t('ecole.page.titre')}
          sous={t('ecole.page.sous')}
          lignes={[
            { cle: 'annee', libelle: t('ecole.page.annee'), valeur: e.anneeCreation ?? nr },
            ...(e.type === 'Auto-école' ? [{ cle: 'horaires', libelle: t('ecole.page.horaires'), valeur: e.horaires?.trim() || nr }] : []),
            { cle: 'presentation', libelle: t('ecole.page.presentation'), valeur: e.description || nr },
            { cle: 'mission', libelle: t('ecole.page.mission'), valeur: e.mission?.trim() || nr },
            { cle: 'pointsCles', libelle: t('ecole.page.pointsCles'), valeur: (e.pointsCles ?? []).map((p) => p.texte).join(' · ') || nr },
            { cle: 'atouts', libelle: t('ecole.page.atouts'), valeur: (e.atouts ?? []).join(' · ') || nr },
            { cle: 'lieuDit', libelle: t('ecole.page.lieuDit'), valeur: e.lieuDit ?? nr },
            { cle: 'site', libelle: t('ecole.page.site'), valeur: e.siteWeb ?? nr },
            { cle: 'rentree', libelle: t('ecole.page.rentree'), valeur: e.rentree || nr },
            { cle: 'formations', libelle: t('ecole.page.formations'), valeur: `${brouillons(f.formations.total, f.formations.publiees)} · ${t('ecole.page.filieres', { count: e.filieres.length })}` },
            { cle: 'actualites', libelle: t('ecole.page.actualites'), valeur: brouillons(f.actualites.total, f.actualites.publiees) },
            { cle: 'medias', libelle: t('ecole.page.medias'), valeur: medias(f.photos.length, f.videos.length) },
          ]}
        />
        <CarteVisuels
          nom={e.nom}
          logo={e.logo}
          couverture={e.couverture}
          galerie={f.photos}
          detail={t('visuels.detail', { medias: medias(f.photos.length, f.videos.length) })}
        />
      </Grille>
    </>
  )
}
