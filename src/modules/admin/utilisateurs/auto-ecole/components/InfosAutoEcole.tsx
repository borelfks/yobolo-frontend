import { useTranslation } from 'react-i18next'
import { Grille } from '@/shared/blocs/Cartes'
import { fcfa } from '@/shared/utils/format'
import { SectionInfos } from '@/modules/admin/utilisateurs/components/Blocs'
import { CarteVisuels, TuilesChiffres, type Tuile } from '@/modules/admin/utilisateurs/components/OngletsEtablissement'
import { useSanction } from '@/modules/admin/utilisateurs/hooks/useSanction'
import { useTexteMedias } from '@/modules/admin/utilisateurs/hooks/useTypeContenu'
import type { FicheAutoEcoleDonnees } from '@/modules/admin/utilisateurs/auto-ecole/hooks/useFicheAutoEcole'

/** Auto-école › Informations : chiffres, ce qu'elle a saisi à l'inscription, sa page publique, l'état du compte, ses visuels. */
export function InfosAutoEcole({ f, tuiles }: { f: FicheAutoEcoleDonnees; tuiles: Tuile[] }) {
  const { t } = useTranslation('admin-utilisateurs')
  const sanction = useSanction()
  const medias = useTexteMedias()
  const { a, suivi } = f
  const nr = t('fiche.nonRenseigne')

  return (
    <>
      <TuilesChiffres label={t('fiche.chiffres')} tuiles={tuiles} />
      <Grille colonnes="deux" className="items-start">
        <SectionInfos
          titre={t('autoEcole.infos.titre')}
          sous={t('autoEcole.infos.sous')}
          lignes={[
            { cle: 'type', libelle: t('ecole.infos.type'), valeur: t('types.long.autoEcole') },
            { cle: 'nom', libelle: t('ecole.infos.nom'), valeur: a.nom },
            { cle: 'tel', libelle: t('ecole.infos.telephone'), valeur: a.telephone },
            { cle: 'email', libelle: t('ecole.infos.email'), valeur: a.email },
            { cle: 'region', libelle: t('ecole.infos.region'), valeur: a.region },
            { cle: 'dep', libelle: t('ecole.infos.departement'), valeur: suivi.departement ?? nr },
            { cle: 'ville', libelle: t('ecole.infos.ville'), valeur: a.ville },
            { cle: 'quartier', libelle: t('ecole.infos.quartier'), valeur: a.quartier },
            { cle: 'adresse', libelle: t('ecole.infos.adresse'), valeur: a.adresse ?? nr },
          ]}
        />
        <SectionInfos
          titre={t('ecole.page.titre')}
          sous={t('ecole.page.sous')}
          lignes={[
            { cle: 'annee', libelle: t('ecole.page.annee'), valeur: String(a.creation) },
            { cle: 'permis', libelle: t('autoEcole.page.permis'), valeur: f.permis.map((p) => `${p.id} — ${p.nom}`).join('\n') || nr },
            { cle: 'tarifs', libelle: t('autoEcole.page.tarifs'), valeur: f.permis.map((p) => `${p.id} : ${fcfa(p.prix)}`).join('\n') || nr },
            { cle: 'site', libelle: t('ecole.page.site'), valeur: a.site || nr },
            { cle: 'medias', libelle: t('ecole.page.medias'), valeur: medias(f.photos.length, f.videos.length) },
          ]}
        />
        <SectionInfos
          titre={t('reglages.titre')}
          sous={t('reglages.sous')}
          lignes={[
            { cle: 'statut', libelle: t('reglages.statut'), valeur: t(`statut.${suivi.statut}`) },
            { cle: 'sanctions', libelle: t('reglages.sanctions'), valeur: sanction.texte(suivi.sanction) },
          ]}
        />
        <CarteVisuels
          nom={a.nom}
          logo={a.logo}
          couverture={a.image}
          galerie={f.photos}
          detail={t('visuels.detail', { medias: medias(f.photos.length, f.videos.length) })}
        />
      </Grille>
    </>
  )
}
