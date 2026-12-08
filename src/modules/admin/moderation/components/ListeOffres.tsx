import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { num } from '@/shared/utils/format'
import type { LigneOffre } from '@/modules/admin/moderation/hooks/useModeration'
import { estMasque } from '@/modules/admin/moderation/moderationRegles'
import { ActionsModeration } from './ActionsModeration'
import { BadgeStatut } from './BadgeStatut'
import { CelluleContenu, CelluleTexte } from './CelluleContenu'

/** Modération › Offres d'emploi : les offres publiées par les entreprises ; une offre masquée n'est plus montrée aux personnes. */
export function ListeOffres({ lignes }: { lignes: LigneOffre[] }) {
  const { t } = useTranslation('admin-moderation')
  return (
    <TableauDonnees
      label={t('offres.titre')}
      donnees={lignes}
      getId={(l) => l.id}
      tuiles={
        <Grille colonnes="quatre" className="md:grid-cols-3">
          <TuileChiffre nom={t('offres.tuiles.total')} valeur={num(lignes.length)} />
          <TuileChiffre nom={t('offres.tuiles.candidatures')} valeur={num(lignes.reduce((n, l) => n + l.candidatures, 0))} />
          <TuileChiffre nom={t('offres.tuiles.masquees')} valeur={num(lignes.filter((l) => estMasque(l.statut)).length)} />
        </Grille>
      }
      recherche={{ placeholder: t('offres.recherche'), texte: (l) => `${l.titre} ${l.domaine} ${l.entreprise}` }}
      colonnes={[
        { id: 'offre', entete: t('offres.colonnes.offre'), largeur: 'minmax(0, 2fr)', cellule: (l) => <CelluleContenu titre={l.titre} sous={l.domaine} /> },
        { id: 'entreprise', entete: t('offres.colonnes.entreprise'), largeur: 'minmax(0, 1.4fr)', cellule: (l) => <CelluleTexte>{l.entreprise}</CelluleTexte> },
        { id: 'date', entete: t('offres.colonnes.date'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <CelluleTexte>{l.publiee}</CelluleTexte> },
        { id: 'candidatures', entete: t('offres.colonnes.candidatures'), largeur: 'minmax(0, 0.7fr)', cellule: (l) => <CelluleTexte>{num(l.candidatures)}</CelluleTexte> },
        { id: 'statut', entete: t('offres.colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <BadgeStatut statut={l.statut} /> },
      ]}
      actions={(l) => <ActionsModeration ligne={l} voir="offre" />}
      largeurActions="170px"
      vide={{ titre: t('vide') }}
      unite={t('offres.unite')}
    />
  )
}
