import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Button } from '@/shared/shadcn/button'
import { num } from '@/shared/utils/format'
import { ActionsCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { BadgeStatut, CelluleIdentite } from '@/modules/admin/utilisateurs/components/Blocs'
import type { LignePersonne } from '@/modules/admin/utilisateurs/hooks/useComptes'
import { useMoment } from '@/modules/admin/utilisateurs/hooks/useMoment'
import { dansLesDerniersJours } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { formaterDate } from '@/shared/utils/dates'
import { TON_PROFIL_PRO } from '@/shared/utils/emploi'
import { chiffresDuNumero } from '@/shared/utils/telephone'
import { Badge } from '@/shared/shadcn/badge'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'

type FiltreStatut = 'tous' | 'Actif' | 'Suspendu'
type FiltreDate = 'toutes' | '7' | '30' | '365'
type FiltreProfil = 'tous' | 'En attente' | 'Validé' | 'Refusé' | 'brouillon' | 'aucun'
const PROFILS: FiltreProfil[] = ['tous', 'En attente', 'Validé', 'Refusé', 'brouillon', 'aucun']

/** Utilisateurs › Personnes physiques : chiffres, recherche, filtres (statut, région, inscription) et la liste. */
export function ListePersonnes({ lignes }: { lignes: LignePersonne[] }) {
  const { t } = useTranslation('admin-utilisateurs')
  const quand = useMoment()
  const [statut, setStatut] = useState<FiltreStatut>('tous')
  const [region, setRegion] = useState('toutes')
  const [inscription, setInscription] = useState<FiltreDate>('toutes')
  // Le profil professionnel : « À valider » trouve tout de suite ceux qui attendent l'équipe (2026-12-28).
  const [profil, setProfil] = useState<FiltreProfil>('tous')
  const [remise, setRemise] = useState(0)
  const regions = [...new Set(lignes.flatMap((l) => (l.region ? [l.region] : [])))].sort((a, b) => a.localeCompare(b))
  const filtrees = lignes.filter(
    (l) =>
      (statut === 'tous' || l.statut === statut) &&
      (region === 'toutes' || l.region === region) &&
      (inscription === 'toutes' || dansLesDerniersJours(l.inscritLe, Number(inscription))) &&
      (profil === 'tous' || (profil === 'aucun' ? !l.profilPro : l.profilPro === profil)),
  )
  const reinitialiser = () => {
    setStatut('tous')
    setRegion('toutes')
    setInscription('toutes')
    setProfil('tous')
    setRemise((n) => n + 1)
  }

  const colonnes: Colonne<LignePersonne>[] = [
    { id: 'personne', entete: t('personnes.colonnes.personne'), largeur: 'minmax(0, 1.6fr)', cellule: (l) => <CelluleIdentite nom={l.nom} sous={l.telephone} image={l.photo} civilite={l.civilite} /> },
    { id: 'ville', entete: t('personnes.colonnes.ville'), largeur: '0.9fr', cellule: (l) => l.ville },
    { id: 'inscrite', entete: t('personnes.colonnes.inscrite'), largeur: '0.9fr', cellule: (l) => formaterDate(l.inscritLe, 'abregee') },
    { id: 'statut', entete: t('personnes.colonnes.statut'), largeur: '0.8fr', cellule: (l) => <BadgeStatut statut={l.statut} /> },
    {
      id: 'profilPro',
      entete: t('personnes.colonnes.profilPro'),
      largeur: '0.9fr',
      cellule: (l) => (l.profilPro ? <Badge variant={l.profilPro === 'brouillon' ? 'gray' : TON_PROFIL_PRO[l.profilPro]}>{t(`personnes.profils.${l.profilPro}`)}</Badge> : <span className="text-muted-foreground">—</span>),
    },
    { id: 'connexion', entete: t('personnes.colonnes.connexion'), largeur: '1fr', cellule: (l) => quand(l.derniereActivite) },
  ]

  return (
    <TableauDonnees
      key={remise}
      label={t('onglets.personnes')}
      donnees={filtrees}
      colonnes={colonnes}
      getId={(l) => l.id}
      // Le numéro se trouve aussi tapé sans espaces ni indicatif (« 677000009 »).
      recherche={{ placeholder: t('personnes.recherche'), texte: (l) => `${l.nom} ${l.telephone} ${chiffresDuNumero(l.telephone)} ${l.email ?? ''}` }}
      tuiles={
        <Grille colonnes="cinq">
          <TuileChiffre nom={t('personnes.tuiles.total')} valeur={num(lignes.length)} />
          <TuileChiffre nom={t('personnes.tuiles.actives')} valeur={num(lignes.filter((l) => l.statut === 'Actif').length)} />
          <TuileChiffre nom={t('personnes.tuiles.suspendues')} valeur={num(lignes.filter((l) => l.statut === 'Suspendu').length)} />
          <TuileChiffre nom={t('personnes.tuiles.nouvelles')} valeur={num(lignes.filter((l) => dansLesDerniersJours(l.inscritLe, 30)).length)} />
          <TuileChiffre nom={t('personnes.tuiles.profilsAValider')} valeur={num(lignes.filter((l) => l.profilPro === 'En attente').length)} />
        </Grille>
      }
      filtres={
        <>
          <FiltreDeroulant
            label={t('filtres.statut')}
            valeur={statut}
            surChoix={setStatut}
            options={[
              { valeur: 'tous', libelle: t('filtres.tousStatuts') },
              { valeur: 'Actif', libelle: t('statut.Actif') },
              { valeur: 'Suspendu', libelle: t('statut.Suspendu') },
            ]}
          />
          <FiltreDeroulant label={t('filtres.profilPro')} valeur={profil} surChoix={setProfil} options={PROFILS.map((p) => ({ valeur: p, libelle: p === 'tous' ? t('filtres.tousProfils') : t(`personnes.profils.${p}`) }))} />
          <FiltreDeroulant label={t('filtres.region')} valeur={region} surChoix={setRegion} options={[{ valeur: 'toutes', libelle: t('filtres.toutesRegions') }, ...regions.map((r) => ({ valeur: r, libelle: r }))]} />
          <FiltreDeroulant
            label={t('filtres.inscription')}
            valeur={inscription}
            surChoix={setInscription}
            options={[
              { valeur: 'toutes', libelle: t('filtres.toutesDates') },
              { valeur: '7', libelle: t('filtres.jours7') },
              { valeur: '30', libelle: t('filtres.jours30') },
              { valeur: '365', libelle: t('filtres.mois12') },
            ]}
          />
        </>
      }
      actions={(l) => (
        <ActionsCompte
          cible={{ type: 'personne', id: l.id, nom: l.nom }}
          statut={l.statut}
          voir={
            <Button asChild variant="secondary" size="sm" className="text-meta">
              <Link to="/admin/utilisateurs/personnes/$id/{-$onglet}" params={{ id: l.id, onglet: undefined }} aria-label={t('actions.voirNom', { nom: l.nom })}>
                {t('actions.voir')}
              </Link>
            </Button>
          }
        />
      )}
      largeurActions="130px"
      vide={{
        titre: t('personnes.vide'),
        texte: t('filtres.videTexte'),
        action: (
          <Button variant="secondary" size="md" onClick={reinitialiser}>
            {t('filtres.reinitialiser')}
          </Button>
        ),
      }}
      unite={t('personnes.unite')}
    />
  )
}
