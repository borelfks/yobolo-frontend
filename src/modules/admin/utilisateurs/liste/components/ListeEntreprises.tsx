import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { parseISO } from 'date-fns'
import { useCollection } from '@/data'
import { BadgeEntreprise } from '@/shared/blocs/BadgesEmploi'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { Entreprise, StatutEntreprise } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { etatOffre } from '@/shared/utils/emploi'
import { num } from '@/shared/utils/format'
import { ActionsCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { useSansSiteWeb } from '@/modules/admin/utilisateurs/hooks/useSansSiteWeb'
import { BadgeStatut, CelluleIdentite } from '@/modules/admin/utilisateurs/components/Blocs'
import { statutDe } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { nomsDesDomaines } from '@/data/hooks'

type Filtre = 'toutes' | StatutEntreprise
export type LigneEntreprise = Entreprise & { domaineNom: string; offresEnLigne: number }

/**
 * Utilisateurs › Entreprises : chiffres, « Bon à savoir », puces par statut et
 * la liste ; « Voir » ouvre la fiche de l'entreprise (où on la valide ou la refuse).
 */
export function ListeEntreprises() {
  const { t } = useTranslation('admin-utilisateurs')
  const entreprises = useCollection('entreprises')
  const domaines = useCollection('domainesExpertise')
  const offres = useCollection('offres')
  const statuts = useCollection('statutsComptes')
  const [aujourdhui] = useState(() => new Date())
  const [filtre, setFiltre] = useState<Filtre>('toutes')
  const lignes: LigneEntreprise[] = [...entreprises]
    .sort((a, b) => b.le.localeCompare(a.le))
    .map((e) => ({ ...e, domaineNom: nomsDesDomaines(domaines, e.domaines).join(', ') || '—', offresEnLigne: offres.filter((o) => o.entrepriseId === e.id && etatOffre(o, aujourdhui) !== 'fermee').length }))
  const nombre = (s: StatutEntreprise) => lignes.filter((l) => l.statut === s).length
  const visibles = lignes.filter((l) => filtre === 'toutes' || l.statut === filtre)
  const sansSite = useSansSiteWeb('entreprise', visibles.map((l) => l.id))
  const colonnes: Colonne<LigneEntreprise>[] = [
    { id: 'entreprise', entete: t('entreprises.colonne'), largeur: 'minmax(0, 1.8fr)', cellule: (l) => <CelluleIdentite nom={l.nom} sous={l.domaineNom} image={l.logo} defaut="entreprise" /> },
    { id: 'ville', entete: t('entreprises.colonnes.ville'), largeur: '0.8fr', cellule: (l) => l.ville },
    { id: 'offres', entete: t('entreprises.colonnes.offres'), largeur: '0.7fr', cellule: (l) => num(l.offresEnLigne) },
    { id: 'inscrite', entete: t('entreprises.colonnes.inscrite'), largeur: '0.8fr', cellule: (l) => formaterDate(parseISO(l.le), 'abregee') },
    { id: 'statut', entete: t('entreprises.colonnes.statut'), largeur: '1fr', cellule: (l) => (
      <span className="flex flex-wrap gap-1.5">
        <BadgeEntreprise statut={l.statut} />
        {statutDe(statuts, l.id) === 'Suspendu' && <BadgeStatut statut="Suspendu" />}
      </span>
    ) },
  ]
  return (
    <>
      <TableauDonnees
        label={t('onglets.entreprises')}
        donnees={visibles}
        colonnes={colonnes}
        getId={(l) => l.id}
        recherche={{ placeholder: t('entreprises.recherche'), texte: (l) => `${l.nom} ${l.sigle ?? ''} ${l.domaineNom} ${l.ville}` }}
        tuiles={
          <Grille colonnes="cinq">
            <TuileChiffre nom={t('entreprises.tuiles.total')} valeur={num(lignes.length)} />
            <TuileChiffre nom={t('entreprises.tuiles.enAttente')} valeur={num(nombre('En attente'))} />
            <TuileChiffre nom={t('entreprises.tuiles.validees')} valeur={num(nombre('Validée'))} />
            <TuileChiffre nom={t('entreprises.tuiles.offres')} valeur={num(lignes.reduce((n, l) => n + l.offresEnLigne, 0))} />
            <TuileChiffre nom={t('sansSite.nom')} valeur={num(sansSite.sans)} detail={t('sansSite.detail', { total: num(sansSite.total), count: sansSite.demandees })} />
          </Grille>
        }
        conseil={
          <>
            <b>{t('bonASavoir')}</b>
            <span>{t('entreprises.conseil')}</span>
          </>
        }
        puces={
          <ToggleGroup type="single" variant="outline" value={filtre} onValueChange={(v) => v && setFiltre(v as Filtre)} aria-label={t('entreprises.colonnes.statut')} className="flex-wrap">
            <ToggleGroupItem value="toutes">{t('entreprises.puces.toutes', { count: lignes.length })}</ToggleGroupItem>
            <ToggleGroupItem value="En attente">{t('entreprises.puces.enAttente', { count: nombre('En attente') })}</ToggleGroupItem>
            <ToggleGroupItem value="Validée">{t('entreprises.puces.validees', { count: nombre('Validée') })}</ToggleGroupItem>
            <ToggleGroupItem value="Refusée">{t('entreprises.puces.refusees', { count: nombre('Refusée') })}</ToggleGroupItem>
          </ToggleGroup>
        }
        actions={(l) => (
          <ActionsCompte
            cible={{ type: 'entreprise', id: l.id, nom: l.nom }}
            statut={statutDe(statuts, l.id)}
            voir={
              <Button asChild variant={l.statut === 'En attente' ? 'default' : 'secondary'} size="sm" className="text-meta">
                <Link to="/admin/utilisateurs/entreprises/$id/{-$onglet}" params={{ id: l.id, onglet: undefined }} aria-label={t('actions.voirNom', { nom: l.nom })}>
                  {l.statut === 'En attente' ? t('entreprises.examiner') : t('actions.voir')}
                </Link>
              </Button>
            }
          />
        )}
        largeurActions="150px"
        vide={{ titre: t('entreprises.vide'), texte: t('filtres.videTexteRecherche') }}
        unite={t('entreprises.unite')}
      />
    </>
  )
}
