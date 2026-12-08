import { useTranslation } from 'react-i18next'
import { CelluleContenu, CelluleTexte } from '@/modules/admin/moderation/components/CelluleContenu'
import { useLibelles } from '@/modules/admin/moderation/hooks/useLibelles'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import type { LigneSignalement } from '@/modules/admin/signalements/hooks/useSignalements'
import { ilYA } from '@/modules/admin/moderation/moderationRegles'
import { cleDecision } from '@/modules/admin/signalements/signalementsRegles'
import { ActionsTraite } from './ActionsSignalement'

/** La décision prise : « Masqué » ou « Supprimé » en gris, « Ignoré » en bleu, « Auteur suspendu » en rouge. */
function BadgeDecision({ statut }: { statut: string }) {
  const { t } = useTranslation('admin-signalements')
  const cle = cleDecision(statut)
  const variante = cle === 'suspendu' ? 'red' : cle === 'masque' || cle === 'supprime' ? 'gray' : 'blue'
  return <Badge variant={variante}>{cle ? t(`decisions.${cle}`) : statut}</Badge>
}

/** 9.2 Signalements › Traités : la décision prise, quand et par quel administrateur. */
export function ListeTraites({ lignes }: { lignes: LigneSignalement[] }) {
  const { t } = useTranslation('admin-signalements')
  const libelles = useLibelles()
  return (
    <TableauDonnees
      label={t('traites.titre')}
      donnees={lignes}
      getId={(l) => l.id}
      recherche={{ placeholder: t('recherche'), texte: (l) => `${l.s.contenu} ${l.s.auteur} ${l.s.motif} ${l.s.traitePar ?? ''}` }}
      colonnes={[
        {
          id: 'contenu',
          entete: t('colonnes.contenu'),
          largeur: 'minmax(0, 2.2fr)',
          cellule: (l) => <CelluleContenu titre={l.s.contenu} sous={t('traites.sous', { type: libelles.type(l.s.type), auteur: l.s.auteur, count: l.s.nombre })} />,
        },
        { id: 'motif', entete: t('colonnes.motif'), largeur: 'minmax(0, 1fr)', cellule: (l) => <CelluleTexte>{libelles.motif(l.s.motif)}</CelluleTexte> },
        { id: 'decision', entete: t('colonnes.decision'), largeur: 'minmax(0, 0.9fr)', cellule: (l) => <BadgeDecision statut={l.s.statut} /> },
        { id: 'le', entete: t('colonnes.le'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <CelluleTexte>{l.s.traiteLe ? ilYA(l.s.traiteLe) : l.s.quand}</CelluleTexte> },
        { id: 'par', entete: t('colonnes.par'), largeur: 'minmax(0, 1.1fr)', cellule: (l) => <CelluleTexte>{l.s.traitePar ?? '—'}</CelluleTexte> },
      ]}
      actions={(l) => <ActionsTraite ligne={l} />}
      largeurActions="60px"
      vide={{ titre: t('traites.vide') }}
      unite={t('traites.unite')}
    />
  )
}
