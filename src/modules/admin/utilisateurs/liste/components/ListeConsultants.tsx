import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Button } from '@/shared/shadcn/button'
import { num } from '@/shared/utils/format'
import { ActionsCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { BadgeStatut, CelluleIdentite } from '@/modules/admin/utilisateurs/components/Blocs'
import type { LigneConsultant } from '@/modules/admin/utilisateurs/hooks/useComptes'

/** Utilisateurs › Consultants (experts) : chiffres, « Bon à savoir », recherche et la liste. */
export function ListeConsultants({ lignes, publient, publications }: { lignes: LigneConsultant[]; publient: number; publications: number }) {
  const { t } = useTranslation('admin-utilisateurs')
  const colonnes: Colonne<LigneConsultant>[] = [
    { id: 'expert', entete: t('consultants.colonnes.expert'), largeur: 'minmax(0, 1.7fr)', cellule: (l) => <CelluleIdentite nom={l.nom} image={l.photo} rond /> },
    { id: 'domaine', entete: t('consultants.colonnes.domaine'), largeur: '1fr', cellule: (l) => l.domaine },
    { id: 'ville', entete: t('consultants.colonnes.ville'), largeur: '0.8fr', cellule: (l) => l.ville },
    { id: 'publications', entete: t('consultants.colonnes.publications'), largeur: '0.8fr', cellule: (l) => num(l.publications) },
    { id: 'statut', entete: t('consultants.colonnes.statut'), largeur: '0.8fr', cellule: (l) => <BadgeStatut statut={l.statut} /> },
  ]
  return (
    <TableauDonnees
      label={t('consultants.titre')}
      donnees={lignes}
      colonnes={colonnes}
      getId={(l) => l.id}
      recherche={{ placeholder: t('consultants.recherche'), texte: (l) => `${l.nom} ${l.domaine} ${l.ville}` }}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('consultants.tuiles.total')} valeur={num(lignes.length)} />
          <TuileChiffre nom={t('consultants.tuiles.publient')} valeur={num(publient)} />
          <TuileChiffre nom={t('consultants.tuiles.suspendus')} valeur={num(lignes.filter((l) => l.statut === 'Suspendu').length)} />
          <TuileChiffre nom={t('consultants.tuiles.publications')} valeur={num(publications)} />
        </Grille>
      }
      conseil={
        <>
          <b>{t('bonASavoir')}</b>
          <span>{t('consultants.conseil')}</span>
        </>
      }
      actions={(l) => (
        <ActionsCompte
          cible={{ type: 'consultant', id: l.id, nom: l.nom }}
          statut={l.statut}
          voir={
            <Button asChild variant="secondary" size="sm" className="text-meta">
              <Link to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id: l.id }} aria-label={t('actions.voirNom', { nom: l.nom })}>
                {t('actions.voir')}
              </Link>
            </Button>
          }
        />
      )}
      largeurActions="130px"
      vide={{ titre: t('consultants.vide'), texte: t('filtres.videTexteRecherche') }}
      unite={t('consultants.unite')}
    />
  )
}

/** Utilisateurs › Entreprises : les comptes Entreprise ne sont pas encore ouverts. */
export function ListeEntreprises() {
  const { t } = useTranslation('admin-utilisateurs')
  return (
    <TableauDonnees
      label={t('onglets.entreprises')}
      donnees={[]}
      colonnes={[{ id: 'entreprise', entete: t('entreprises.colonne'), largeur: '1fr', cellule: () => null }]}
      getId={() => ''}
      recherche={{ placeholder: t('entreprises.recherche'), texte: () => '' }}
      vide={{
        titre: t('entreprises.videTitre'),
        texte: t('entreprises.videTexte'),
        action: (
          <Button asChild variant="secondary" size="md" className="mt-1">
            <Link to="/admin/fonctionnalites">{t('entreprises.voirFonctionnalites')}</Link>
          </Button>
        ),
      }}
      unite={t('entreprises.unite')}
    />
  )
}
