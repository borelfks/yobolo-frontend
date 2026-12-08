import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Button } from '@/shared/shadcn/button'
import { num } from '@/shared/utils/format'
import type { LigneAvis } from '@/modules/admin/moderation/hooks/useModeration'
import { estMasque } from '@/modules/admin/moderation/moderationRegles'
import { ActionsModeration } from './ActionsModeration'
import { BadgeStatut } from './BadgeStatut'
import { CelluleContenu, CelluleTexte } from './CelluleContenu'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'

const NOTES = [5, 4, 3, 2, 1]

/** 8.2 Modération › Avis : chiffres, recherche, filtres (note, statut) et liste des avis sur les établissements et auto-écoles. */
export function ListeAvis({ lignes }: { lignes: LigneAvis[] }) {
  const { t } = useTranslation('admin-moderation')
  const [note, setNote] = useState('tous')
  const [statut, setStatut] = useState('tous')
  const filtrees = lignes.filter((l) => (note === 'tous' || String(l.avis.note) === note) && (statut === 'tous' || (statut === 'masque') === estMasque(l.statut)))
  const filtre = note !== 'tous' || statut !== 'tous'
  const reinitialiser = () => {
    setNote('tous')
    setStatut('tous')
  }

  return (
    <TableauDonnees
      label={t('avis.titre')}
      donnees={filtrees}
      getId={(l) => l.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('avis.tuiles.total')} valeur={num(lignes.length)} />
          <TuileChiffre nom={t('avis.tuiles.visibles')} valeur={num(lignes.filter((l) => !estMasque(l.statut)).length)} />
          <TuileChiffre nom={t('avis.tuiles.masques')} valeur={num(lignes.filter((l) => estMasque(l.statut)).length)} />
          <TuileChiffre nom={t('avis.tuiles.signales')} valeur={num(lignes.filter((l) => l.aTraiter.length > 0).length)} />
        </Grille>
      }
      recherche={{ placeholder: t('avis.recherche'), texte: (l) => `${l.avis.auteur} ${l.avis.cible} ${l.avis.texte}` }}
      filtres={
        <>
          <FiltreDeroulant label={t('avis.note')} tous={{ valeur: 'tous', libelle: t('avis.toutesNotes') }} valeur={note} surChoix={setNote} options={NOTES.map((n) => ({ valeur: String(n), libelle: t('avis.etoiles', { count: n }) }))} />
          <FiltreDeroulant
            label={t('filtres.statut')}
            tous={{ valeur: 'tous', libelle: t('filtres.tousStatuts') }}
            valeur={statut}
            surChoix={setStatut}
            options={[
              { valeur: 'visible', libelle: t('statuts.visible') },
              { valeur: 'masque', libelle: t('statuts.masque') },
            ]}
          />
        </>
      }
      colonnes={[
        { id: 'avis', entete: t('avis.colonnes.avis'), largeur: 'minmax(0, 2.2fr)', cellule: (l) => <CelluleContenu titre={t('masquer.citation', { texte: l.avis.texte })} sous={l.avis.auteur} auteur={l.avis.auteur} /> },
        { id: 'sur', entete: t('avis.colonnes.sur'), largeur: 'minmax(0, 1.3fr)', cellule: (l) => <CelluleTexte>{l.avis.cible}</CelluleTexte> },
        {
          id: 'note',
          entete: t('avis.colonnes.note'),
          largeur: 'minmax(0, 0.7fr)',
          cellule: (l) => (
            <CelluleTexte fort>
              <span aria-hidden>{'★'.repeat(l.avis.note) + '☆'.repeat(Math.max(0, 5 - l.avis.note))}</span>
              <span className="sr-only">{t('avis.surCinq', { note: num(l.avis.note) })}</span>
            </CelluleTexte>
          ),
        },
        { id: 'date', entete: t('avis.colonnes.date'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <CelluleTexte>{l.avis.quand}</CelluleTexte> },
        { id: 'statut', entete: t('avis.colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <BadgeStatut statut={l.statut} /> },
      ]}
      actions={(l) => <ActionsModeration ligne={l} voir="avis" />}
      largeurActions="170px"
      vide={{
        titre: t('vide'),
        action: filtre ? (
          <Button variant="secondary" size="md" onClick={reinitialiser}>
            {t('filtres.reinitialiser')}
          </Button>
        ) : undefined,
      }}
      unite={t('avis.unite')}
    />
  )
}
