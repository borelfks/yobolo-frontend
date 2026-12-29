import type {
  Entreprise,
  BrouillonCandidature,
  Offre,
  Candidature,
  Entretien,
  ProfilPro,
  AvisTalent,
  LangueEmploi,
  EntreeJournal,
  EntreeHistorique,
  Fonctionnalite,
  ParametresPlateforme,
  PreferenceNotificationAdmin,
  StatistiqueJournaliere,
  SourceVisites,
  StatutDeCompte,
  Moderation,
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
  ActiviteSecurite,
  Evenement,
  FormationPopulaire,
  MediaEtablissement,
  RubriqueGalerie,
  Actualite,
  Compte,
  DiplomeType,
  PermisInfo,
  Quartier,
  Region,
  RolePro,
  SemestreProgramme,
  TuileAnnuaire,
  TypeEcoleInfo,
  Ville,
  AvisAutoEcole,
  AvisEtablissement,
  DocumentPro,
  Etablissement,
  FavoriEnregistre,
  Formation,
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
  ServiceConsultant,
  ExpertiseConsultant,
  ExperienceConsultant,
  RealisationConsultant,
  AvisConsultant,
  DisponibiliteConsultant,
  DocumentConsultant,
  DemandeConsultation,
  RendezVous,
  SessionFormation,
  InscriptionFormation,
  PaiementConsultation,
  MessageConsultation,
  Mission,
  DemandeDevis,
  DevisConsultant,
  RetraitConsultant,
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
  sessions: SessionAutoEcole
  avisEtablissements: AvisEtablissement
  avisAutoEcoles: AvisAutoEcole
  actualites: Actualite
  documents: DocumentPro
  faq: QuestionFaq
  utilisateurs: UtilisateurPro
  preinscriptions: Preinscription
  inscriptionsAutoEcole: InscriptionAutoEcole
  favoris: FavoriEnregistre
  parametres: ParametresEtablissement
  comptes: Compte
  typesEcole: TypeEcoleInfo
  tuilesAnnuaire: TuileAnnuaire
  diplomes: DiplomeType
  regions: Region
  villes: Ville
  quartiers: Quartier
  departements: Departement
  arrondissements: Arrondissement
  programme: SemestreProgramme
  permis: PermisInfo
  roles: RolePro
  activiteSecurite: ActiviteSecurite
  evenements: Evenement
  medias: MediaEtablissement
  formationsPopulaires: FormationPopulaire
  rubriquesGalerie: RubriqueGalerie
  // Accueil de l'utilisateur connecté
  domainesExpertise: DomaineExpertise
  experts: Expert
  // Univers Consultation : l'espace du consultant et sa page publique
  servicesConsultant: ServiceConsultant
  expertisesConsultant: ExpertiseConsultant
  experiencesConsultant: ExperienceConsultant
  realisationsConsultant: RealisationConsultant
  avisConsultants: AvisConsultant
  disponibilitesConsultant: DisponibiliteConsultant
  documentsConsultant: DocumentConsultant
  demandesConsultation: DemandeConsultation
  rendezVous: RendezVous
  sessionsFormation: SessionFormation
  inscriptionsFormation: InscriptionFormation
  paiementsConsultation: PaiementConsultation
  messagesConsultation: MessageConsultation
  missions: Mission
  demandesDevis: DemandeDevis
  devisConsultant: DevisConsultant
  retraits: RetraitConsultant
  publications: Publication
  enregistrements: Enregistrement
  jaimes: Jaime
  signalements: Signalement
  fichiers: Fichier
  piecesEtablissement: PieceEtablissement
  accordsEtablissement: AccordEtablissement
  nomenclatureFormations: ElementNomenclature
  notificationsCompte: NotificationCompte
  demandesAssistance: DemandeAssistance
  messagesAssistance: MessageAssistance
  signalementsAvis: SignalementAvis
  commentaires: Commentaire
  lectures: Lecture
  sujetsPublication: SujetPublication
  // Accueil connecté : carrousel
  bandeauxAccueil: BandeauAccueil
  // Administration (équipe YIBOLO)
  journal: EntreeJournal
  historiques: EntreeHistorique
  fonctionnalites: Fonctionnalite
  parametresPlateforme: ParametresPlateforme
  preferencesNotifications: PreferenceNotificationAdmin
  statistiquesJournalieres: StatistiqueJournaliere
  sourcesVisites: SourceVisites
  statutsComptes: StatutDeCompte
  moderations: Moderation
  entreprises: Entreprise
  offres: Offre
  candidatures: Candidature
  brouillonsCandidature: BrouillonCandidature
  entretiens: Entretien
  profilsPro: ProfilPro
  avisTalents: AvisTalent
  languesEmploi: LangueEmploi
}

export type CollectionName = keyof Collections

export const COLLECTIONS = [
  'etablissements',
  'formations',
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
  'diplomes',
  'regions',
  'villes',
  'quartiers',
  'departements',
  'arrondissements',
  'programme',
  'permis',
  'roles',
  'activiteSecurite',
  'evenements',
  'medias',
  'formationsPopulaires',
  'rubriquesGalerie',
  'domainesExpertise',
  'experts',
  'servicesConsultant',
  'expertisesConsultant',
  'experiencesConsultant',
  'realisationsConsultant',
  'avisConsultants',
  'disponibilitesConsultant',
  'documentsConsultant',
  'demandesConsultation',
  'rendezVous',
  'sessionsFormation',
  'inscriptionsFormation',
  'paiementsConsultation',
  'messagesConsultation',
  'missions',
  'demandesDevis',
  'devisConsultant',
  'retraits',
  'publications',
  'enregistrements',
  'jaimes',
  'signalements',
  'fichiers',
  'piecesEtablissement',
  'accordsEtablissement',
  'nomenclatureFormations',
  'notificationsCompte',
  'demandesAssistance',
  'messagesAssistance',
  'signalementsAvis',
  'commentaires',
  'lectures',
  'sujetsPublication',
  'bandeauxAccueil',
  'journal',
  'historiques',
  'fonctionnalites',
  'parametresPlateforme',
  'preferencesNotifications',
  'statistiquesJournalieres',
  'sourcesVisites',
  'statutsComptes',
  'moderations',
  'entreprises',
  'offres',
  'candidatures',
  'brouillonsCandidature',
  'entretiens',
  'profilsPro',
  'avisTalents',
  'languesEmploi',
] as const satisfies readonly CollectionName[]

/** Identifiant des enregistrements de la maquette, visibles pour tous les établissements. */
export const POUR_TOUS = '*'
