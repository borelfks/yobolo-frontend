import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { BadgeConsultant } from '@/shared/blocs/BadgesConsultation'
import { Button } from '@/shared/shadcn/button'
import { num } from '@/shared/utils/format'
import { ActionsCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { BadgeStatut, CelluleIdentite } from '@/modules/admin/utilisateurs/components/Blocs'
import type { LigneConsultant } from '@/modules/admin/utilisateurs/hooks/useComptes'

/** Utilisateurs › Consultants (experts) : chiffres, « Bon à savoir », recherche et la liste. */
export function ListeConsultants({ lignes, publient, publications }: { lignes: LigneConsultant[]; publient: number; publications: number }) {
  const { t } = useTranslation('admin-utilisateurs')
  const colonnes: Colonne<LigneConsultant>[] = [
    { id: 'expert', entete: t('consultants.colonnes.expert'), largeur: 'minmax(0, 1.6fr)', cellule: (l) => <CelluleIdentite nom={l.nom} image={l.photo} civilite={l.civilite} rond /> },
    { id: 'domaine', entete: t('consultants.colonnes.domaine'), largeur: '1fr', cellule: (l) => l.domaine },
    { id: 'ville', entete: t('consultants.colonnes.ville'), largeur: '0.8fr', cellule: (l) => l.ville },
    { id: 'publications', entete: t('consultants.colonnes.publications'), largeur: '0.7fr', cellule: (l) => num(l.publications) },
    { id: 'verification', entete: t('consultants.colonnes.verification'), largeur: '1.4fr', cellule: (l) => <BadgeConsultant statut={l.verification} /> },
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
          <TuileChiffre nom={t('consultants.tuiles.total')} valeur={num(lignes.length)} detail={t('consultants.tuiles.detailPublications', { count: publications })} />
          <TuileChiffre nom={t('consultants.tuiles.publient')} valeur={num(publient)} />
          <TuileChiffre nom={t('consultants.tuiles.suspendus')} valeur={num(lignes.filter((l) => l.statut === 'Suspendu').length)} />
          <TuileChiffre nom={t('consultants.tuiles.aVerifier')} valeur={num(lignes.filter((l) => l.verification === 'En attente').length)} />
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
            <Button asChild variant={l.verification === 'En attente' ? 'default' : 'secondary'} size="sm" className="text-meta">
              <Link to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id: l.id, onglet: l.verification === 'En attente' ? 'documents' : undefined }} aria-label={t('actions.voirNom', { nom: l.nom })}>
                {l.verification === 'En attente' ? t('entreprises.examiner') : t('actions.voir')}
              </Link>
            </Button>
          }
        />
      )}
      largeurActions="150px"
      vide={{ titre: t('consultants.vide'), texte: t('filtres.videTexteRecherche') }}
      unite={t('consultants.unite')}
    />
  )
}
