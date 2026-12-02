import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { StatutCompte, TypeEcole } from '@/shared/types'
import { num } from '@/shared/utils/format'
import { ActionsCompte } from '@/modules/admin/utilisateurs/components/ActionsCompte'
import { BadgeStatut, CelluleIdentite } from '@/modules/admin/utilisateurs/components/Blocs'
import type { LigneAutoEcole, LigneEtablissement } from '@/modules/admin/utilisateurs/hooks/useComptes'
import { CLE_TYPE, moyenne, nomCourtAutoEcole } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'

type FiltreStatut = 'tous' | StatutCompte
type Tri = 'note' | 'nom'
type Puce = 'tous' | 'IPES' | 'CFP' | 'Autre'
const PUCES: Puce[] = ['tous', 'IPES', 'CFP', 'Autre']

/** Ce que les deux listes partagent : filtres statut, région et tri, puis l'ordre. */
function useFiltres<T extends { statut: StatutCompte; region: string; nom: string; note?: number; avis: number }>(lignes: T[]) {
  const [statut, setStatut] = useState<FiltreStatut>('tous')
  const [region, setRegion] = useState('toutes')
  const [tri, setTri] = useState<Tri>('note')
  const [remise, setRemise] = useState(0)
  const regions = [...new Set(lignes.map((l) => l.region))].sort((a, b) => a.localeCompare(b))
  const filtrer = (liste: T[]) =>
    liste
      .filter((l) => (statut === 'tous' || l.statut === statut) && (region === 'toutes' || l.region === region))
      .sort((a, b) => (tri === 'nom' ? a.nom.localeCompare(b.nom) : (b.note ?? 0) - (a.note ?? 0) || b.avis - a.avis))
  return {
    statut, setStatut, region, setRegion, tri, setTri, regions, filtrer, remise,
    reinitialiser: () => {
      setStatut('tous')
      setRegion('toutes')
      setTri('note')
      setRemise((n) => n + 1)
    },
  }
}

/** Les trois listes déroulantes (statut, région, tri) d'une liste d'établissements. */
function Filtres({ f }: { f: Omit<ReturnType<typeof useFiltres>, 'filtrer'> }) {
  const { t } = useTranslation('admin-utilisateurs')
  return (
    <>
      <FiltreDeroulant
        label={t('filtres.statut')}
        valeur={f.statut}
        surChoix={f.setStatut}
        options={[
          { valeur: 'tous', libelle: t('filtres.tousStatuts') },
          { valeur: 'Actif', libelle: t('statut.Actif') },
          { valeur: 'Suspendu', libelle: t('statut.Suspendu') },
        ]}
      />
      <FiltreDeroulant label={t('filtres.region')} valeur={f.region} surChoix={f.setRegion} options={[{ valeur: 'toutes', libelle: t('filtres.toutesRegions') }, ...f.regions.map((r) => ({ valeur: r, libelle: r }))]} />
      <FiltreDeroulant
        label={t('filtres.tri')}
        valeur={f.tri}
        surChoix={f.setTri}
        options={[
          { valeur: 'note', libelle: t('filtres.triNote') },
          { valeur: 'nom', libelle: t('filtres.triNom') },
        ]}
      />
    </>
  )
}

/** « ★ 4,7 (3) » ou « Pas encore d’avis ». */
function Note({ note, avis }: { note?: number; avis: number }) {
  const { t } = useTranslation('admin-utilisateurs')
  return note === undefined ? <span className="text-muted-foreground">{t('note.aucune')}</span> : <span>{t('note.courte', { note: num(note), count: avis })}</span>
}

/** Le détail « Note moyenne 4,7 / 5 » d'une tuile « Avis reçus ». */
function useNoteMoyenne(lignes: { note?: number; avis: number }[]) {
  const { t } = useTranslation('admin-utilisateurs')
  const notes = lignes.flatMap((l) => (l.note === undefined ? [] : Array<number>(l.avis).fill(l.note)))
  const m = moyenne(notes)
  return { avis: lignes.reduce((s, l) => s + l.avis, 0), detail: m === undefined ? t('note.aucune') : t('note.moyenne', { note: num(m) }) }
}

/** Utilisateurs › Écoles : chiffres, recherche, filtres, puces par type et la liste des IPES, CFP et Autres. */
export function ListeEcoles({ lignes, formationsPubliees }: { lignes: LigneEtablissement[]; formationsPubliees: number }) {
  const { t } = useTranslation('admin-utilisateurs')
  const f = useFiltres(lignes)
  const [puce, setPuce] = useState<Puce>('tous')
  const nb = (type: TypeEcole) => lignes.filter((l) => l.type === type).length
  const notes = useNoteMoyenne(lignes)
  const filtrees = f.filtrer(lignes.filter((l) => puce === 'tous' || l.type === puce))

  const colonnes: Colonne<LigneEtablissement>[] = [
    { id: 'etab', entete: t('etablissements.colonnes.etablissement'), largeur: 'minmax(0, 1.9fr)', cellule: (l) => <CelluleIdentite nom={l.nom} image={l.logo} sous={t('etablissements.lieu', { ville: l.ville, quartier: l.quartier, region: l.region })} /> },
    { id: 'type', entete: t('etablissements.colonnes.type'), largeur: '0.6fr', cellule: (l) => t(`types.court.${CLE_TYPE[l.type]}`) },
    { id: 'formations', entete: t('etablissements.colonnes.formations'), largeur: '0.7fr', cellule: (l) => num(l.formations) },
    { id: 'note', entete: t('etablissements.colonnes.note'), largeur: '0.9fr', cellule: (l) => <Note note={l.note} avis={l.avis} /> },
    { id: 'statut', entete: t('etablissements.colonnes.statut'), largeur: '0.8fr', cellule: (l) => <BadgeStatut statut={l.statut} /> },
  ]

  return (
    <TableauDonnees
      key={f.remise}
      label={t('onglets.ecoles')}
      donnees={filtrees}
      colonnes={colonnes}
      getId={(l) => l.id}
      recherche={{ placeholder: t('etablissements.recherche'), texte: (l) => `${l.nom} ${l.sigle} ${l.ville} ${l.quartier}` }}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('etablissements.tuiles.ecoles')} valeur={num(lignes.length)} detail={t('etablissements.tuiles.detailTypes', { ipes: nb('IPES'), cfp: nb('CFP'), autres: nb('Autre') })} />
          <TuileChiffre nom={t('etablissements.tuiles.formations')} valeur={num(formationsPubliees)} />
          <TuileChiffre nom={t('etablissements.tuiles.avis')} valeur={num(notes.avis)} detail={notes.detail} />
          <TuileChiffre nom={t('etablissements.tuiles.suspendues')} valeur={num(lignes.filter((l) => l.statut === 'Suspendu').length)} />
        </Grille>
      }
      filtres={<Filtres f={f} />}
      puces={
        <ToggleGroup type="single" variant="outline" value={puce} onValueChange={(v) => setPuce(PUCES.find((p) => p === v) ?? 'tous')} aria-label={t('filtres.filtrer')} className="flex-wrap">
          {PUCES.map((p) => (
            <ToggleGroupItem key={p} value={p}>
              {t(`types.puce.${p === 'tous' ? 'tous' : CLE_TYPE[p]}`, { count: p === 'tous' ? lignes.length : nb(p) })}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      }
      actions={(l) => (
        <ActionsCompte
          cible={{ type: 'ecole', id: l.id, nom: l.nom, nomCourt: l.sigle || l.nom }}
          statut={l.statut}
          voir={
            <Button asChild variant="secondary" size="sm" className="text-meta">
              <Link to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={{ id: l.id, onglet: undefined }} aria-label={t('actions.voirNom', { nom: l.nom })}>
                {t('actions.voir')}
              </Link>
            </Button>
          }
        />
      )}
      largeurActions="130px"
      vide={{ titre: t('etablissements.vide'), texte: t('filtres.videTexte'), action: <BoutonReinitialiser surClic={() => { setPuce('tous'); f.reinitialiser() }} /> }}
      unite={t('etablissements.unite')}
    />
  )
}

/** Utilisateurs › Auto-écoles : chiffres, recherche, filtres et la liste. */
export function ListeAutoEcoles({ lignes }: { lignes: LigneAutoEcole[] }) {
  const { t } = useTranslation('admin-utilisateurs')
  const f = useFiltres(lignes)
  const notes = useNoteMoyenne(lignes)
  const filtrees = f.filtrer(lignes)

  const colonnes: Colonne<LigneAutoEcole>[] = [
    { id: 'etab', entete: t('etablissements.colonnes.etablissement'), largeur: 'minmax(0, 1.9fr)', cellule: (l) => <CelluleIdentite nom={l.nom} image={l.logo} sous={t('etablissements.lieu', { ville: l.ville, quartier: l.quartier, region: l.region })} /> },
    { id: 'type', entete: t('etablissements.colonnes.type'), largeur: '0.6fr', cellule: () => t('types.court.autoEcole') },
    { id: 'permis', entete: t('etablissements.colonnes.permis'), largeur: '0.7fr', cellule: (l) => l.permis.join(', ') },
    { id: 'note', entete: t('etablissements.colonnes.note'), largeur: '0.9fr', cellule: (l) => <Note note={l.note} avis={l.avis} /> },
    { id: 'statut', entete: t('etablissements.colonnes.statut'), largeur: '0.8fr', cellule: (l) => <BadgeStatut statut={l.statut} /> },
  ]

  return (
    <TableauDonnees
      key={f.remise}
      label={t('onglets.autoEcoles')}
      donnees={filtrees}
      colonnes={colonnes}
      getId={(l) => l.id}
      recherche={{ placeholder: t('etablissements.recherche'), texte: (l) => `${l.nom} ${l.ville} ${l.quartier}` }}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('etablissements.tuiles.autoEcoles')} valeur={num(lignes.length)} />
          <TuileChiffre nom={t('etablissements.tuiles.actives')} valeur={num(lignes.filter((l) => l.statut === 'Actif').length)} />
          <TuileChiffre nom={t('etablissements.tuiles.avis')} valeur={num(notes.avis)} detail={notes.detail} />
          <TuileChiffre nom={t('etablissements.tuiles.suspendues')} valeur={num(lignes.filter((l) => l.statut === 'Suspendu').length)} />
        </Grille>
      }
      filtres={<Filtres f={f} />}
      actions={(l) => (
        <ActionsCompte
          cible={{ type: 'auto-ecole', id: l.id, nom: l.nom, nomCourt: nomCourtAutoEcole(l.nom) }}
          statut={l.statut}
          voir={
            <Button asChild variant="secondary" size="sm" className="text-meta">
              <Link to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={{ id: l.id, onglet: undefined }} aria-label={t('actions.voirNom', { nom: l.nom })}>
                {t('actions.voir')}
              </Link>
            </Button>
          }
        />
      )}
      largeurActions="130px"
      vide={{ titre: t('etablissements.vide'), texte: t('filtres.videTexte'), action: <BoutonReinitialiser surClic={f.reinitialiser} /> }}
      unite={t('etablissements.unite')}
    />
  )
}

function BoutonReinitialiser({ surClic }: { surClic: () => void }) {
  const { t } = useTranslation('admin-utilisateurs')
  return (
    <Button variant="secondary" size="md" onClick={surClic}>
      {t('filtres.reinitialiser')}
    </Button>
  )
}
