import { useCollection } from '@/data'
import type { PermisCode, StatutCompte, StatutConsultant, TypeEcole, StatutProfilPro } from '@/shared/types'
import { statutConsultant } from '@/shared/utils/consultation'
import { moyenne, statutDe } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { nomsDesDomaines, useAutoEcoles, useEtablissements } from '@/data/hooks'
import { usePersonnes } from '@/modules/admin/hooks/usePersonnes'

export type LignePersonne = { id: string; nom: string; telephone: string; ville: string; region?: string; inscritLe: string; statut: StatutCompte; derniereActivite: string; email?: string; photo?: string; civilite?: string; /** L'état de son profil professionnel : « brouillon » s'il n'est pas encore envoyé, rien sans profil. */ profilPro?: StatutProfilPro | 'brouillon' }
export type LigneEtablissement = { id: string; nom: string; sigle: string; type: TypeEcole; logo?: string; ville: string; quartier: string; region: string; formations: number; note?: number; avis: number; statut: StatutCompte }
export type LigneAutoEcole = { id: string; nom: string; logo?: string; ville: string; quartier: string; region: string; permis: PermisCode[]; note?: number; avis: number; statut: StatutCompte }
export type LigneConsultant = { id: string; nom: string; photo: string; civilite?: string; domaine: string; ville: string; publications: number; statut: StatutCompte; /** La vérification par YIBOLO (inscription). */ verification: StatutConsultant }

/**
 * Tous les comptes de l'admin, par type, avec ce que les listes en montrent
 * (calculé à partir des données : statut, région, nombre de formations
 * publiées, note moyenne et nombre d'avis, nombre de publications).
 */
export function useListeComptes() {
  const personnes = usePersonnes()
  const etablissements = useEtablissements({ avecSuspendus: true })
  const autoEcoles = useAutoEcoles({ avecSuspendus: true })
  const experts = useCollection('experts')
  const statuts = useCollection('statutsComptes')
  const formations = useCollection('formations')
  const avisEtab = useCollection('avisEtablissements')
  const avisAuto = useCollection('avisAutoEcoles')
  const publications = useCollection('publications').filter((p) => p.statut === 'publiee')
  const domaines = useCollection('domainesExpertise')
  const comptes = useCollection('comptes')
  const regionDe = useRegionDeVille()

  const profils = useCollection('profilsPro')
  const lignesPersonnes: LignePersonne[] = personnes.map((p) => {
    // Le compte de la personne, par son identifiant (pas par son nom : deux personnes peuvent le partager).
    const compte = comptes.find((c) => c.id === p.id)
    const profil = profils.find((x) => x.compteId === p.id)
    return {
      ...p,
      region: regionDe(p.ville),
      email: compte?.identifiant.includes('@') ? compte.identifiant : undefined,
      photo: compte?.avatar || undefined,
      civilite: compte?.civilite,
      profilPro: profil ? (profil.statut ?? (profil.metiers.length ? 'brouillon' : undefined)) : undefined,
    }
  })

  const lignesEcoles: LigneEtablissement[] = etablissements.map((e) => {
    const notes = avisEtab.filter((a) => a.etablissementId === e.id).map((a) => a.note)
    return {
      id: e.id,
      nom: e.nom,
      sigle: e.sigle,
      type: e.type,
      logo: e.logo ?? e.vignette ?? e.image,
      ville: e.ville,
      quartier: e.quartier,
      region: e.region,
      formations: formations.filter((f) => f.etablissementId === e.id).length,
      note: moyenne(notes),
      avis: notes.length,
      statut: statutDe(statuts, e.id),
    }
  })

  const lignesAutoEcoles: LigneAutoEcole[] = autoEcoles.map((a) => {
    const notes = avisAuto.filter((x) => x.autoEcoleId === a.id).map((x) => x.note)
    return {
      id: a.id,
      nom: a.nom,
      logo: a.logo ?? a.image,
      ville: a.ville,
      quartier: a.quartier,
      region: a.region,
      permis: [...a.permis].sort(),
      note: moyenne(notes),
      avis: notes.length,
      statut: statutDe(statuts, a.id),
    }
  })

  const lignesConsultants: LigneConsultant[] = experts.map((x) => ({
    id: x.id,
    nom: x.nom,
    photo: x.photo,
    civilite: x.civilite,
    domaine: nomsDesDomaines(domaines, x.domaines).join(', '),
    ville: x.ville,
    publications: publications.filter((p) => p.auteurType === 'expert' && p.auteurId === x.id).length,
    statut: statutDe(statuts, x.id),
    verification: statutConsultant(x),
  }))

  return { personnes: lignesPersonnes, ecoles: lignesEcoles, autoEcoles: lignesAutoEcoles, consultants: lignesConsultants }
}

/** La région d'une ville, d'après le découpage (arrondissement → département → région), sinon la table `villes`. */
export function useRegionDeVille() {
  const arrondissements = useCollection('arrondissements')
  const departements = useCollection('departements')
  const villes = useCollection('villes')
  const parVille = new Map<string, string>()
  for (const v of villes) parVille.set(v.nom, v.region)
  for (const a of arrondissements) {
    const region = departements.find((d) => d.id === a.departement)?.region
    if (region && !parVille.has(a.ville)) parVille.set(a.ville, region)
  }
  return (ville: string) => parVille.get(ville)
}
