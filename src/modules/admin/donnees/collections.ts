import type {
  Actualite,
  Administrateur,
  ParametresPlateforme,
  Arrondissement,
  AutoEcole,
  AvisAModerer,
  AvisAutoEcole,
  AvisEtablissement,
  Commentaire,
  CommentaireAModerer,
  Compte,
  ContenuEcole,
  Departement,
  DiplomeType,
  Domaine,
  DomaineExpertise,
  EntreeHistorique,
  EntreeJournal,
  Etablissement,
  Expert,
  Fonctionnalite,
  Formation,
  PermisInfo,
  Personne,
  PhotoAutoEcole,
  PreferenceNotificationAdmin,
  Publication,
  Quartier,
  Region,
  SignalementAdmin,
  DemandeAssistance,
  SourceVisites,
  StatistiqueJournaliere,
  StatutDeCompte,
  SujetPublication,
  TypeEcoleInfo,
  Video,
  Ville,
} from '@/modules/admin/types'

/**
 * Les tables de l'admin et le type de leurs éléments. Une table = un fichier de
 * fausses données (fausses-donnees/<table>.json) aujourd'hui, un point de l'API
 * de yibolo-backend demain. Les premières viennent du front (même histoire).
 */
export type Collections = {
  etablissements: Etablissement
  autoEcoles: AutoEcole
  experts: Expert
  publications: Publication
  commentaires: Commentaire
  avisEtablissements: AvisEtablissement
  avisAutoEcoles: AvisAutoEcole
  actualites: Actualite
  formations: Formation
  regions: Region
  departements: Departement
  arrondissements: Arrondissement
  quartiers: Quartier
  villes: Ville
  domainesExpertise: DomaineExpertise
  sujetsPublication: SujetPublication
  domaines: Domaine
  diplomes: DiplomeType
  permis: PermisInfo
  typesEcole: TypeEcoleInfo
  videos: Video
  photosAutoEcole: PhotoAutoEcole
  comptes: Compte
  personnes: Personne
  statutsComptes: StatutDeCompte
  administrateurs: Administrateur
  journal: EntreeJournal
  historiques: EntreeHistorique
  fonctionnalites: Fonctionnalite
  preferencesNotifications: PreferenceNotificationAdmin
  statistiquesJournalieres: StatistiqueJournaliere
  sourcesVisites: SourceVisites
  moderationAvis: AvisAModerer
  moderationCommentaires: CommentaireAModerer
  contenusEcoles: ContenuEcole
  signalements: SignalementAdmin
  parametresPlateforme: ParametresPlateforme
  demandesAssistance: DemandeAssistance
}

export type CollectionName = keyof Collections

export const COLLECTIONS = [
  'etablissements',
  'autoEcoles',
  'experts',
  'publications',
  'commentaires',
  'avisEtablissements',
  'avisAutoEcoles',
  'actualites',
  'formations',
  'regions',
  'departements',
  'arrondissements',
  'quartiers',
  'villes',
  'domainesExpertise',
  'sujetsPublication',
  'domaines',
  'diplomes',
  'permis',
  'typesEcole',
  'videos',
  'photosAutoEcole',
  'comptes',
  'personnes',
  'statutsComptes',
  'administrateurs',
  'journal',
  'historiques',
  'fonctionnalites',
  'preferencesNotifications',
  'statistiquesJournalieres',
  'sourcesVisites',
  'moderationAvis',
  'moderationCommentaires',
  'contenusEcoles',
  'signalements',
  'parametresPlateforme',
  'demandesAssistance',
] as const satisfies readonly CollectionName[]

/** Valeur d'`etablissementId` pour un contenu affiché partout (repris du front). */
export const POUR_TOUS = '*'
