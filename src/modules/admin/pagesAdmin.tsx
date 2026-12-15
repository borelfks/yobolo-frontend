import { useParams } from '@tanstack/react-router'
import { MessagePage } from '@/shared/blocs/Etats'
import { Assistance } from '@/modules/admin/assistance/pages/Assistance'
import { Consultations } from '@/modules/admin/consultations/pages/Consultations'
import { Equipe } from '@/modules/admin/equipe/pages/Equipe'
import { Fonctionnalites } from '@/modules/admin/fonctionnalites/pages/Fonctionnalites'
import { ONGLETS_MODERATION, type OngletModeration } from '@/modules/admin/moderation/moderationRegles'
import { Moderation } from '@/modules/admin/moderation/pages/Moderation'
import { Parametres } from '@/modules/admin/parametres/pages/Parametres'
import { estOngletParametres } from '@/modules/admin/parametres/parametresOnglets'
import { DecoupageGeographique } from '@/modules/admin/referentiels/decoupage-geographique/pages/DecoupageGeographique'
import { ListesReferentiels } from '@/modules/admin/referentiels/listes/pages/ListesReferentiels'
import { estOngletReferentiel } from '@/modules/admin/referentiels/referentiels'
import { NomenclatureFormations } from '@/modules/admin/referentiels/nomenclature/pages/NomenclatureFormations'
import { ListesEmploi } from '@/modules/admin/referentiels/emploi/pages/ListesEmploi'
import { Signalements } from '@/modules/admin/signalements/pages/Signalements'
import { Statistiques } from '@/modules/admin/statistiques/pages/Statistiques'
import { estOngletStatistiques } from '@/modules/admin/statistiques/statistiquesCalculs'
import { FicheAutoEcole } from '@/modules/admin/utilisateurs/auto-ecole/pages/FicheAutoEcole'
import { FicheConsultant } from '@/modules/admin/utilisateurs/consultant/pages/FicheConsultant'
import { FicheEcole } from '@/modules/admin/utilisateurs/ecole/pages/FicheEcole'
import { FicheEntreprise } from '@/modules/admin/utilisateurs/entreprise/pages/FicheEntreprise'
import { ListeUtilisateurs } from '@/modules/admin/utilisateurs/liste/pages/ListeUtilisateurs'
import { FichePersonne } from '@/modules/admin/utilisateurs/personne/pages/FichePersonne'
import { ONGLETS_CONSULTANT, ONGLETS_ENTREPRISE, ONGLETS_ETABLISSEMENT, ONGLETS_LISTE, ONGLETS_PERSONNE, ongletValide } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { VueEnsemble } from '@/modules/admin/vue-d-ensemble/pages/VueEnsemble'

/*
 * Les pages de l'administration (/admin…), telles que la table des routes les
 * charge à la demande : chacune vérifie son onglet (un segment inconnu affiche
 * « Page introuvable ») puis affiche la page de sa partie.
 */

/** Le segment d'onglet de l'adresse (« traitees », « ecoles »…), absent pour le premier onglet. */
function useOnglet(): string | undefined {
  const { onglet } = useParams({ strict: false }) as { onglet?: string }
  return onglet
}

const Introuvable = () => <MessagePage type="404" />

/** 1. Vue d'ensemble. */
export function AdminVueEnsemble() {
  return <VueEnsemble />
}

/** 2. Statistiques. */
export function AdminStatistiques() {
  const onglet = useOnglet()
  return onglet !== undefined && !estOngletStatistiques(onglet) ? <Introuvable /> : <Statistiques />
}

/** 3. Utilisateurs : personnes physiques (sans segment), écoles, auto-écoles, consultants, entreprises. */
export function AdminUtilisateurs() {
  return ongletValide(useOnglet(), ONGLETS_LISTE) ? <ListeUtilisateurs /> : <Introuvable />
}

/** 4. Fiche d'une personne. */
export function AdminFichePersonne() {
  return ongletValide(useOnglet(), ONGLETS_PERSONNE) ? <FichePersonne /> : <Introuvable />
}

/** 5. Fiche d'une école (IPES, CFP, Autre). */
export function AdminFicheEcole() {
  return ongletValide(useOnglet(), ONGLETS_ETABLISSEMENT) ? <FicheEcole /> : <Introuvable />
}

/** 6. Fiche d'une auto-école. */
export function AdminFicheAutoEcole() {
  return ongletValide(useOnglet(), ONGLETS_ETABLISSEMENT) ? <FicheAutoEcole /> : <Introuvable />
}

/** 7. Fiche d'un consultant. */
export function AdminFicheConsultant() {
  return ongletValide(useOnglet(), ONGLETS_CONSULTANT) ? <FicheConsultant /> : <Introuvable />
}

/** 7 bis. Fiche d'une entreprise. */
export function AdminFicheEntreprise() {
  return ongletValide(useOnglet(), ONGLETS_ENTREPRISE) ? <FicheEntreprise /> : <Introuvable />
}

// « publications » est le premier onglet : il n'a pas de segment dans l'adresse.
const estOngletModeration = (o: string): o is OngletModeration => o !== 'publications' && (ONGLETS_MODERATION as readonly string[]).includes(o)

/** 8. Modération. */
export function AdminModeration() {
  const onglet = useOnglet()
  if (onglet !== undefined && !estOngletModeration(onglet)) return <Introuvable />
  return <Moderation onglet={onglet ?? 'publications'} />
}

/** 9. Signalements : à traiter (sans segment), traités. */
export function AdminSignalements() {
  const onglet = useOnglet()
  if (onglet !== undefined && onglet !== 'traites') return <Introuvable />
  return <Signalements onglet={onglet === 'traites' ? 'traites' : 'a-traiter'} />
}

/** Assistance : à traiter (sans segment), traitées. */
export function AdminAssistance() {
  const onglet = useOnglet()
  if (onglet !== undefined && onglet !== 'traitees') return <Introuvable />
  return <Assistance onglet={onglet === 'traitees' ? 'traitees' : 'a-traiter'} />
}

/** Consultations : rendez-vous (sans segment), demandes, paiements. */
export function AdminConsultations() {
  const onglet = useOnglet()
  if (onglet !== undefined && onglet !== 'demandes' && onglet !== 'missions' && onglet !== 'formations' && onglet !== 'paiements' && onglet !== 'avis') return <Introuvable />
  return <Consultations onglet={(onglet as 'demandes' | 'missions' | 'formations' | 'paiements' | 'avis' | undefined) ?? 'rendez-vous'} />
}

/** 10. Référentiels : les listes. */
export function AdminReferentiels() {
  const onglet = useOnglet() ?? 'expertise'
  if (!estOngletReferentiel(onglet)) return <Introuvable />
  if (onglet === 'formations') return <NomenclatureFormations />
  if (onglet === 'emploi') return <ListesEmploi />
  return <ListesReferentiels listes={onglet === 'galerie' ? ['galerie', 'galerieAuto'] : [onglet]} />
}

/** 10.6 à 10.13 Référentiels › Découpage géographique. */
export function AdminDecoupage() {
  return <DecoupageGeographique />
}

/** 11. Fonctionnalités à venir. */
export function AdminFonctionnalites() {
  return <Fonctionnalites />
}

/** 12. Équipe (super administrateur). */
export function AdminEquipe() {
  return <Equipe />
}

/** 13. Paramètres. */
export function AdminParametres() {
  const onglet = useOnglet()
  return onglet !== undefined && !estOngletParametres(onglet) ? <Introuvable /> : <Parametres />
}
