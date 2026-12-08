import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { num } from '@/shared/utils/format'
import type { LigneContenu } from '@/modules/admin/moderation/hooks/useModeration'
import { useLibelles } from '@/modules/admin/moderation/hooks/useLibelles'
import { estMasque } from '@/modules/admin/moderation/moderationRegles'
import { ActionsModeration } from './ActionsModeration'
import { BadgeStatut } from './BadgeStatut'
import { CelluleContenu, CelluleTexte } from './CelluleContenu'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'

/** Les familles du filtre « Type » et les types de contenu qu'elles regroupent (valeurs des données). */
const FAMILLES = { actualites: ['Actualité'], medias: ['Photo', 'Vidéo'], documents: ['Document'] } as const
type Famille = keyof typeof FAMILLES
const dans = (famille: Famille, type: string) => (FAMILLES[famille] as readonly string[]).includes(type)

/** 8.4 Modération › Contenus des écoles : actualités, photos, vidéos et documents publiés par les établissements. */
export function ListeContenusEcoles({ lignes }: { lignes: LigneContenu[] }) {
  const { t } = useTranslation('admin-moderation')
  const [famille, setFamille] = useState('tous')
  const filtrees = lignes.filter((l) => famille === 'tous' || dans(famille as Famille, l.contenu.type))
  const compter = (f: Famille) => lignes.filter((l) => dans(f, l.contenu.type)).length
  const libelles = useLibelles()

  return (
    <TableauDonnees
      label={t('contenus.titre')}
      donnees={filtrees}
      getId={(l) => l.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('contenus.tuiles.actualites')} valeur={num(compter('actualites'))} />
          <TuileChiffre nom={t('contenus.tuiles.medias')} valeur={num(compter('medias'))} />
          <TuileChiffre nom={t('contenus.tuiles.documents')} valeur={num(compter('documents'))} />
          <TuileChiffre nom={t('contenus.tuiles.masques')} valeur={num(lignes.filter((l) => estMasque(l.statut)).length)} />
        </Grille>
      }
      recherche={{ placeholder: t('contenus.recherche'), texte: (l) => `${l.contenu.titre} ${l.contenu.etablissement}` }}
      filtres={
        <FiltreDeroulant
          label={t('contenus.type')}
          tous={{ valeur: 'tous', libelle: t('contenus.tousTypes') }}
          valeur={famille}
          surChoix={setFamille}
          options={(Object.keys(FAMILLES) as Famille[]).map((f) => ({ valeur: f, libelle: t(`contenus.tuiles.${f}`) }))}
        />
      }
      colonnes={[
        { id: 'contenu', entete: t('contenus.colonnes.contenu'), largeur: 'minmax(0, 2fr)', cellule: (l) => <CelluleContenu titre={l.contenu.titre} /> },
        { id: 'type', entete: t('contenus.colonnes.type'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <Badge variant="blue">{libelles.type(l.contenu.type)}</Badge> },
        { id: 'etablissement', entete: t('contenus.colonnes.etablissement'), largeur: 'minmax(0, 1.6fr)', cellule: (l) => <CelluleTexte>{l.contenu.etablissement}</CelluleTexte> },
        { id: 'date', entete: t('contenus.colonnes.date'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <CelluleTexte>{l.contenu.quand}</CelluleTexte> },
        { id: 'statut', entete: t('contenus.colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <BadgeStatut statut={l.statut} /> },
      ]}
      actions={(l) => <ActionsModeration ligne={l} voir="contenu" />}
      largeurActions="170px"
      vide={{
        titre: t('vide'),
        action:
          famille !== 'tous' ? (
            <Button variant="secondary" size="md" onClick={() => setFamille('tous')}>
              {t('filtres.reinitialiser')}
            </Button>
          ) : undefined,
      }}
      unite={t('contenus.unite')}
    />
  )
}
