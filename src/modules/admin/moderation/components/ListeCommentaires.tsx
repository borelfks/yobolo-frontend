import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { num } from '@/shared/utils/format'
import type { LigneCommentaire } from '@/modules/admin/moderation/hooks/useModeration'
import { estMasque } from '@/modules/admin/moderation/moderationRegles'
import { ActionsModeration } from './ActionsModeration'
import { BadgeStatut } from './BadgeStatut'
import { CelluleContenu, CelluleTexte } from './CelluleContenu'

/** 8.3 Modération › Commentaires : chiffres, recherche et liste des commentaires sous les publications. */
export function ListeCommentaires({ lignes }: { lignes: LigneCommentaire[] }) {
  const { t } = useTranslation('admin-moderation')
  return (
    <TableauDonnees
      label={t('commentaires.titre')}
      donnees={lignes}
      getId={(l) => l.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('commentaires.tuiles.total')} valeur={num(lignes.length)} />
          <TuileChiffre nom={t('commentaires.tuiles.visibles')} valeur={num(lignes.filter((l) => !estMasque(l.statut)).length)} />
          <TuileChiffre nom={t('commentaires.tuiles.masques')} valeur={num(lignes.filter((l) => estMasque(l.statut)).length)} />
          <TuileChiffre nom={t('commentaires.tuiles.signales')} valeur={num(lignes.filter((l) => l.aTraiter.length > 0).length)} />
        </Grille>
      }
      recherche={{ placeholder: t('commentaires.recherche'), texte: (l) => `${l.commentaire.auteur} ${l.commentaire.texte}` }}
      colonnes={[
        {
          id: 'commentaire',
          entete: t('commentaires.colonnes.commentaire'),
          largeur: 'minmax(0, 2.2fr)',
          cellule: (l) => <CelluleContenu titre={t('masquer.citation', { texte: l.commentaire.texte })} sous={l.commentaire.auteur} auteur={l.commentaire.auteur} />,
        },
        { id: 'publication', entete: t('commentaires.colonnes.publication'), largeur: 'minmax(0, 1.6fr)', cellule: (l) => <CelluleTexte>{l.commentaire.publication}</CelluleTexte> },
        { id: 'date', entete: t('commentaires.colonnes.date'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <CelluleTexte>{l.commentaire.quand}</CelluleTexte> },
        { id: 'statut', entete: t('commentaires.colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <BadgeStatut statut={l.statut} /> },
      ]}
      actions={(l) => <ActionsModeration ligne={l} voir="commentaire" />}
      largeurActions="170px"
      vide={{ titre: t('vide') }}
      unite={t('commentaires.unite')}
    />
  )
}
