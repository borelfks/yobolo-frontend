import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Button } from '@/shared/shadcn/button'
import { num } from '@/shared/utils/format'
import type { LignePublication } from '@/modules/admin/moderation/hooks/useModeration'
import { estMasque } from '@/modules/admin/moderation/moderationRegles'
import { ActionsModeration } from './ActionsModeration'
import { BadgeStatut } from './BadgeStatut'
import { CelluleContenu, CelluleTexte } from './CelluleContenu'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'

/** 8.1 Modération › Publications : chiffres, recherche, filtres (domaine, statut) et liste des publications de l'accueil. */
export function ListePublications({ lignes }: { lignes: LignePublication[] }) {
  const { t } = useTranslation('admin-moderation')
  const [domaine, setDomaine] = useState('tous')
  const [statut, setStatut] = useState('tous')
  const filtrees = lignes.filter((l) => (domaine === 'tous' || l.domaineId === domaine) && (statut === 'tous' || (statut === 'masquee') === estMasque(l.statut)))
  const domaines = [...new Map(lignes.filter((l) => l.domaineId).map((l) => [l.domaineId ?? '', l.domaine])).entries()].map(([valeur, libelle]) => ({ valeur, libelle }))
  const filtre = domaine !== 'tous' || statut !== 'tous'
  const reinitialiser = () => {
    setDomaine('tous')
    setStatut('tous')
  }

  return (
    <TableauDonnees
      label={t('publications.titre')}
      donnees={filtrees}
      getId={(l) => l.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('publications.tuiles.total')} valeur={num(lignes.length)} />
          <TuileChiffre nom={t('publications.tuiles.visibles')} valeur={num(lignes.filter((l) => !estMasque(l.statut)).length)} />
          <TuileChiffre nom={t('publications.tuiles.masquees')} valeur={num(lignes.filter((l) => estMasque(l.statut)).length)} />
          <TuileChiffre nom={t('publications.tuiles.signalees')} valeur={num(lignes.filter((l) => l.aTraiter.length > 0).length)} />
        </Grille>
      }
      recherche={{ placeholder: t('publications.recherche'), texte: (l) => `${l.extrait} ${l.auteur}` }}
      filtres={
        <>
          <FiltreDeroulant label={t('publications.domaine')} tous={{ valeur: 'tous', libelle: t('publications.tousDomaines') }} valeur={domaine} surChoix={setDomaine} options={domaines} />
          <FiltreDeroulant
            label={t('filtres.statut')}
            tous={{ valeur: 'tous', libelle: t('filtres.tousStatuts') }}
            valeur={statut}
            surChoix={setStatut}
            options={[
              { valeur: 'visible', libelle: t('statuts.visible') },
              { valeur: 'masquee', libelle: t('statuts.masquee') },
            ]}
          />
        </>
      }
      colonnes={[
        { id: 'publication', entete: t('publications.colonnes.publication'), largeur: 'minmax(0, 2.4fr)', cellule: (l) => <CelluleContenu titre={l.extrait} sous={l.qui} photo={l.photo ?? ''} auteur={l.auteur} /> },
        { id: 'domaine', entete: t('publications.colonnes.domaine'), largeur: 'minmax(0, 1fr)', cellule: (l) => <CelluleTexte>{l.domaine}</CelluleTexte> },
        { id: 'lectures', entete: t('publications.colonnes.lectures'), largeur: 'minmax(0, 0.7fr)', cellule: (l) => <CelluleTexte>{num(l.lectures)}</CelluleTexte> },
        { id: 'signalements', entete: t('publications.colonnes.signalements'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <CelluleTexte>{num(l.signalements)}</CelluleTexte> },
        { id: 'statut', entete: t('publications.colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <BadgeStatut statut={l.statut} /> },
      ]}
      actions={(l) => <ActionsModeration ligne={l} voir="publication" />}
      largeurActions="170px"
      vide={{
        titre: t('vide'),
        action: filtre ? (
          <Button variant="secondary" size="md" onClick={reinitialiser}>
            {t('filtres.reinitialiser')}
          </Button>
        ) : undefined,
      }}
      unite={t('publications.unite')}
    />
  )
}
