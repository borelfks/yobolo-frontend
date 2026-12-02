import { useState } from 'react'
import { Flag, Monitor, Sparkles } from 'lucide-react'
import { BarresHorizontales } from '@/shared/blocs/Barres'
import { CarteSection, Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { ChoixPeriode } from '@/shared/blocs/ChoixPeriode'
import { EntetePage } from '@/shared/blocs/EntetePage'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'
import { Conseil, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { GraphiqueBarres } from '@/shared/blocs/GraphiqueBarres'
import { Etape, Initiales, Pastille, Rangee as RangeeListe } from '@/shared/blocs/Rangees'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { points, type Periode } from '@/shared/utils/periodes'
import { Rangee, Section } from './Vitrine'

type Ligne = { id: string; nom: string; ville: string; statut: 'Actif' | 'Suspendu' }
const LIGNES: Ligne[] = [
  { id: '1', nom: 'IPC Yaoundé', ville: 'Yaoundé', statut: 'Actif' },
  { id: '2', nom: 'CFP du BTP', ville: 'Douala', statut: 'Actif' },
  { id: '3', nom: 'Centre Linguistique', ville: 'Bafoussam', statut: 'Suspendu' },
]

/** Les blocs des pages de gestion (espace pro et administration) : un seul code pour les deux. */
export function SectionGestion() {
  const [periode, setPeriode] = useState<Periode>('30')
  const [statut, setStatut] = useState('tous')
  return (
    <Section id="gestion" titre="Pages de gestion" texte="Espace pro et administration : en-tête de page, cartes, chiffres, barres, graphique, rangées, liste de données, conseil et pied de formulaire. Les mêmes blocs partout.">
      <Rangee nom="En-tête de page">
        <div className="w-full">
          <EntetePage titre="Utilisateurs" sousTitre="Tous les comptes de la plateforme." actions={<Button>Ajouter</Button>} />
        </div>
      </Rangee>
      <Rangee nom="Chiffres">
        <Grille colonnes="quatre" className="w-full">
          <TuileChiffre nom="Comptes" valeur="2 412" detail="+4 % sur 30 jours" tendance="hausse" />
          <TuileChiffre nom="Signalements" valeur="12" detail="−2 sur 30 jours" tendance="baisse" />
          <TuileChiffre nom="Établissements" valeur="38" />
          <TuileChiffre nom="Avis" valeur="64" />
        </Grille>
      </Rangee>
      <Rangee nom="Période · graphique">
        <CarteSection titre="Nouveaux comptes" aside={<ChoixPeriode valeur={periode} onChange={setPeriode} />} className="w-full">
          <GraphiqueBarres nom="comptes" points={points(periode, (jour) => (Number(jour.slice(-2)) % 7) + 2)} />
        </CarteSection>
      </Rangee>
      <Rangee nom="Barres">
        <div className="w-full">
          <BarresHorizontales id="ds-barres" titre="Provenance" lignes={[{ nom: 'Recherche', valeur: 120 }, { nom: 'Accueil', valeur: 80 }, { nom: 'Lien direct', valeur: 40 }]} total={240} unite="vues" />
        </div>
      </Rangee>
      <Rangee nom="Pastilles (tons, carrée)">
        <Pastille icone={Flag} ton="rouge" />
        <Pastille icone={Monitor} ton="bleu" />
        <Pastille icone={Sparkles} ton="vert" />
        <Pastille icone={Sparkles} ton="gris" />
        <Pastille icone={Sparkles} ton="ambre" />
        <Pastille icone={Sparkles} ton="violet" />
        <Pastille icone={Sparkles} ton="orange" />
        <Pastille icone={Flag} ton="bleu" carree />
        <Initiales texte="MA" taille="moyenne" />
      </Rangee>
      <Rangee nom="Rangées · étapes">
        <div className="flex w-full flex-col">
          <RangeeListe debut={<Pastille icone={Flag} ton="rouge" />} titre="Avis signalé" detail="Il y a 2 heures" fin={<Badge variant="amber">À traiter</Badge>} />
          <Etape debut={<Pastille icone={Sparkles} ton="vert" />} quand="Hier, 16:20">
            Compte créé
          </Etape>
        </div>
      </Rangee>
      <Rangee nom="Liste de données · filtre">
        <div className="w-full">
          <TableauDonnees<Ligne>
            label="Établissements"
            donnees={LIGNES.filter((l) => statut === 'tous' || l.statut === statut)}
            getId={(l) => l.id}
            unite="établissements"
            recherche={{ placeholder: 'Rechercher un établissement', texte: (l) => l.nom }}
            filtres={<FiltreDeroulant label="Statut" valeur={statut} surChoix={setStatut} tous={{ valeur: 'tous', libelle: 'Tous les statuts' }} options={[{ valeur: 'Actif', libelle: 'Actif' }, { valeur: 'Suspendu', libelle: 'Suspendu' }]} />}
            colonnes={[
              { id: 'nom', entete: 'Nom', largeur: 'minmax(0, 2fr)', cellule: (l) => <b>{l.nom}</b> },
              { id: 'ville', entete: 'Ville', largeur: 'minmax(0, 1fr)', cellule: (l) => l.ville },
              { id: 'statut', entete: 'Statut', largeur: '120px', cellule: (l) => <Badge variant={l.statut === 'Actif' ? 'green' : 'red'}>{l.statut}</Badge> },
            ]}
            vide={{ titre: 'Aucun établissement', texte: 'Changez le filtre.' }}
          />
        </div>
      </Rangee>
      <Rangee nom="Conseil · pied de formulaire">
        <div className="flex w-full flex-col gap-3">
          <Conseil titre="Bon à savoir">Un contenu masqué disparaît du site, sans être supprimé.</Conseil>
          <Conseil>Sans titre : le texte seul.</Conseil>
          <PiedFormulaire>
            <Button variant="outline">Annuler</Button>
            <Button>Enregistrer les modifications</Button>
          </PiedFormulaire>
        </div>
      </Rangee>
    </Section>
  )
}
