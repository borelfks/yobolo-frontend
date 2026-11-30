import type {
  Indicatif,
  MessageAssistance,
  SujetPublication,
  Lecture,
  Arrondissement,
  Departement,
  Commentaire,
  DemandeAssistance,
  Fichier,
  NotificationCompte,
  PieceEtablissement,
  AccordEtablissement,
  ElementNomenclature,
  SignalementAvis,
  Video,
  ActiviteSecurite,
  Evenement,
  FormationPopulaire,
  MediaEtablissement,
  PhotoAutoEcole,
  Actualite,
  Album,
  Compte,
  CritereAvis,
  DiplomeType,
  Domaine,
  NotificationPro,
  PermisInfo,
  Quartier,
  Region,
  RolePro,
  SemestreProgramme,
  TuileAnnuaire,
  TypeEcoleInfo,
  Ville,
  AutoEcole,
  AvisAutoEcole,
  AvisEtablissement,
  DocumentPro,
  Etablissement,
  Favorite,
  Formation,
  FormationPro,
  InscriptionAutoEcole,
  ParametresEtablissement,
  Preinscription,
  QuestionFaq,
  SessionAutoEcole,
  UtilisateurPro,
  DomaineExpertise,
  Enregistrement,
  Expert,
  Jaime,
  Publication,
  Signalement,
  BandeauAccueil,
} from '@/shared/types'

/**
 * Les collections (tables) de la base et le type de leurs éléments : toutes
 * les données de l'application, modifiables ou de référence. Une collection =
 * un fichier de fausses données aujourd'hui (fausses-donnees/<table>.json), un
 * point de l'API de yibolo-backend demain. Chaque élément a un `id` texte.
 */
export type Collections = {
  etablissements: Etablissement
  formations: Formation
  formationsPro: FormationPro
  autoEcoles: AutoEcole
  sessions: SessionAutoEcole
  avisEtablissements: AvisEtablissement
  avisAutoEcoles: AvisAutoEcole
  actualites: Actualite
  documents: DocumentPro
  faq: QuestionFaq
  utilisateurs: UtilisateurPro
  preinscriptions: Preinscription
  inscriptionsAutoEcole: InscriptionAutoEcole
  favoris: Favorite
  parametres: ParametresEtablissement
  comptes: Compte
  typesEcole: TypeEcoleInfo
  tuilesAnnuaire: TuileAnnuaire
  domaines: Domaine
  diplomes: DiplomeType
  regions: Region
  villes: Ville
  quartiers: Quartier
  departements: Departement
  arrondissements: Arrondissement
  indicatifs: Indicatif
  albums: Album
  programme: SemestreProgramme
  permis: PermisInfo
  criteresAvis: CritereAvis
  roles: RolePro
  notifications: NotificationPro
  activiteSecurite: ActiviteSecurite
  evenements: Evenement
  medias: MediaEtablissement
  formationsPopulaires: FormationPopulaire
  photosAutoEcole: PhotoAutoEcole
  // Accueil de l'utilisateur connecté
  domainesExpertise: DomaineExpertise
  experts: Expert
  publications: Publication
  enregistrements: Enregistrement
  jaimes: Jaime
  signalements: Signalement
  fichiers: Fichier
  piecesEtablissement: PieceEtablissement
  accordsEtablissement: AccordEtablissement
  nomenclatureFormations: ElementNomenclature
  videos: Video
  notificationsCompte: NotificationCompte
  demandesAssistance: DemandeAssistance
  messagesAssistance: MessageAssistance
  signalementsAvis: SignalementAvis
  commentaires: Commentaire
  lectures: Lecture
  sujetsPublication: SujetPublication
  // Accueil connecté : carrousel
  bandeauxAccueil: BandeauAccueil
}

export type CollectionName = keyof Collections

export const COLLECTIONS = [
  'etablissements',
  'formations',
  'formationsPro',
  'autoEcoles',
  'sessions',
  'avisEtablissements',
  'avisAutoEcoles',
  'actualites',
  'documents',
  'faq',
  'utilisateurs',
  'preinscriptions',
  'inscriptionsAutoEcole',
  'favoris',
  'parametres',
  'comptes',
  'typesEcole',
  'tuilesAnnuaire',
  'domaines',
  'diplomes',
  'regions',
  'villes',
  'quartiers',
  'departements',
  'arrondissements',
  'indicatifs',
  'albums',
  'programme',
  'permis',
  'criteresAvis',
  'roles',
  'notifications',
  'activiteSecurite',
  'evenements',
  'medias',
  'formationsPopulaires',
  'photosAutoEcole',
  'domainesExpertise',
  'experts',
  'publications',
  'enregistrements',
  'jaimes',
  'signalements',
  'fichiers',
  'piecesEtablissement',
  'accordsEtablissement',
  'nomenclatureFormations',
  'videos',
  'notificationsCompte',
  'demandesAssistance',
  'messagesAssistance',
  'signalementsAvis',
  'commentaires',
  'lectures',
  'sujetsPublication',
  'bandeauxAccueil',
] as const satisfies readonly CollectionName[]

/** Identifiant des enregistrements de la maquette, visibles pour tous les établissements. */
export const POUR_TOUS = '*'
