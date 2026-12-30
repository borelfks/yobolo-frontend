/**
 * Types du domaine Yibolo, à un seul endroit.
 * Les données de démonstration (src/mocks) et les écrans les importent d'ici.
 */

/* --- Écoles (IPES, CFP, Centres linguistiques, Autres) ---------------------- */

export type TypeEcole = 'IPES' | 'CFP' | 'Centre linguistique' | 'Auto-école' | 'Autre'

export type ModeCours = 'Jour' | 'Soir' | 'Jour & Soir'

/* Cours de langue d'un centre linguistique (demande du 2026-12-05). */
/** Niveaux du Cadre européen commun de référence pour les langues (CECRL). */
export type NiveauCecrl = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
export type FormuleCours = 'intensif' | 'extensif' | 'weekend' | 'particulier' | 'entreprise'
export type ModaliteCours = 'presentiel' | 'enLigne' | 'hybride'
export type PublicCours = 'enfants' | 'adolescents' | 'etudiants' | 'adultes' | 'professionnels'

export type Etablissement = {
  /** Badge « Établissement vérifié » retiré par l'équipe YIBOLO (accord expiré, document refusé). */
  badgeRetire?: boolean
  /** Petite image carrée (barre latérale de l'espace pro, encart de la fiche formation). Sans elle : `image`. */
  vignette?: string
  /** Image de gauche de la bannière de l'espace pro (Profil). */
  banniere?: string
  /** Image de droite de la bannière de l'espace pro (« Changer la bannière »). */
  bandeau?: string
  /** Image de couverture (Profil › Médias). */
  couverture?: string
  logo?: string
  /** Photo de l'encart de la préinscription. */
  photoPreinscription?: string
  anneeCreation?: string
  /** Horaires d'ouverture d'une auto-école (Profil › Informations générales ; « Lun – Sam : 08h – 18h »). */
  horaires?: string
  /** Lieu-dit et adresse complète (Profil › Coordonnées). */
  lieuDit?: string
  adresse?: string
  /** Site web (Profil › Coordonnées) ; absent : l’établissement n’en a pas. */
  siteWeb?: string
  /** Auto-école : les permis proposés, son prix pour chacun, ce que comprend le tarif (« Permis & tarifs » de l'espace pro). */
  permis?: PermisCode[]
  tarifs?: Partial<Record<PermisCode, number>>
  inclus?: string[]
  /** Ses autres numéros (Profil › Coordonnées, « Ajouter un numéro », 2026-12-15). */
  autresTelephones?: string[]
  /** Le téléphone principal est aussi son WhatsApp (Profil › Coordonnées) ; absent : oui. */
  whatsapp?: boolean
  /** Numéro de contribuable (Profil › Agrément & documents). Les accords d'ouverture sont dans la table `accordsEtablissement`. */
  niu?: string
  /** Rang parmi les premières cartes de l'annuaire École (absent : après). */
  vedette?: number
  id: string
  nom: string
  sigle: string
  type: TypeEcole
  region: string
  /** Département et arrondissement du découpage officiel (sélection géographique). */
  departement?: string
  arrondissement?: string
  ville: string
  quartier: string
  note: number
  avis: number
  image: string
  filieres: string[]
  formations: number
  description: string
  telephone: string
  email: string
  rentree: string
  /** Photo du bâtiment dans l'en-tête de la fiche. */
  photoFiche?: string
  /** Les points forts (« Nos atouts » de l'onglet Informations), autant que l'école veut, saisis dans Profil › Informations générales. */
  atouts?: string[]
  /** « Notre mission » (onglet Informations › Présentation), saisie dans Profil › Informations générales. */
  mission?: string
  /** Les trois « points clés » en tuiles (Aperçu et onglet Informations › Présentation) : une icône (clé de `ICONES_POINTS_CLES`) et un texte court. */
  pointsCles?: PointCle[]
  /** La photo ou la vidéo à côté de la présentation (Aperçu), déposée dans Profil › Médias. */
  mediaPresentation?: { src: string; video: boolean }
  /** Sa position exacte sur la carte (Profil › Coordonnées) ; sans elle, la carte montre son quartier. */
  position?: PositionCarte
}

export type Formation = {
  /** Photo de l'en-tête de la fiche formation (sinon `image`). */
  photoEntete?: string
  /** Date de mise en ligne (ISO), pour ranger la formation dans le fil de l'accueil. */
  publieeLe?: string
  id: string
  etablissementId: string
  nom: string
  code: string
  filiere: string
  /**
   * Domaine : celui de sa filière dans la nomenclature (calculé à la lecture, `useFormations`) ;
   * enregistré seulement pour un cours de langue (sa langue), hors nomenclature.
   */
  domaine?: string
  diplome: string
  niveau: string
  dureeMois: number
  mode: ModeCours
  rentree: string
  /** Spécialité et option de la nomenclature (table `nomenclatureFormations`) ; le nom est composé à partir d'elles. */
  specialiteId?: string
  optionId?: string
  /** Date limite d'inscription (AAAA-MM-JJ). */
  dateLimite?: string
  image: string
  description: string
  /** Ce que l'établissement publie dans « Créer une formation » ; une partie vide ne s'affiche pas. */
  objectifs?: string[]
  /** Métiers accessibles (onglet « Débouchés »). */
  debouches?: string[]
  /** Secteurs qui recrutent (onglet « Débouchés »). */
  secteurs?: string[]
  /** Évolution de carrière : les postes, dans l'ordre (onglet « Débouchés »). */
  carriere?: string[]
  /** Mode de sélection (« Étude du dossier et/ou entretien »). */
  selection?: string
  /** Pièces à fournir pour l'admission. */
  pieces?: string[]
  /* Un cours de langue (centre linguistique) : la langue est la filière (`filiere`, `domaine`), l'attestation est `diplome`. */
  /** Niveaux CECRL : de `niveauDepart` à `niveauVise`. */
  niveauDepart?: NiveauCecrl
  niveauVise?: NiveauCecrl
  /** Examens préparés (TOEIC, TCF, IELTS, DELF…). */
  examens?: string[]
  /** Volume horaire total, en heures. */
  volumeHoraire?: number
  formules?: FormuleCours[]
  modalite?: ModaliteCours
  publics?: PublicCours[]
  /** Un test de niveau gratuit à l'inscription. */
  testNiveau?: boolean
}

/** Les types d'école qui partagent le même gabarit (IPES, CFP, Centres linguistiques, Autres). */
export type TypeSlug = 'ipes' | 'cfp' | 'centres-linguistiques' | 'autres'

/** Un avis : `le` est sa date (ISO), affichée « il y a 3 jours », « hier »… au moment où on la lit. */
export type Avis = { id: string; nom: string; role: string; note: number; le: string; texte: string; utile: number; avatar: string }

/* --- Auto-écoles et permis ------------------------------------------------- */

export type PermisCode = 'A' | 'B' | 'C' | 'D' | 'E'

export type Permis = {
  code: PermisCode
  nom: string
  vehicule: string
  duree: string
  prix: number
  image: string
  description: string
  /** Sous-titre court des listes (img55). */
  sous: string
  /** Photo de la page Tarifs (img56). */
  tarifImage: string
  ageMin: number
  prerequis?: string
  /** La fiche propose « Être rappelé » au lieu du formulaire de contact. */
  contactRapide?: boolean
}

/**
 * Une auto-école telle que l'affichent les pages publiques. Elle est rangée
 * dans la table `etablissements` (type « Auto-école ») pour partager l'espace
 * pro ; `useAutoEcoles` la présente sous cette forme.
 */
export type AutoEcole = {
  /** Département du découpage officiel. */
  departement?: string
  /** Rang parmi les premières cartes de l'annuaire École (absent : l'auto-école n'y figure pas). */
  vedette?: number
  id: string
  nom: string
  region: string
  ville: string
  quartier: string
  note: number
  avis: number
  formes: number
  /** Sa couverture (sinon sa photo). */
  image: string
  permis: PermisCode[]
  creation: number
  telephone: string
  autresTelephones?: string[]
  /** Le téléphone principal est aussi son WhatsApp ; absent : oui. */
  whatsapp?: boolean
  email: string
  site: string
  adresse?: string
  logo?: string
  position?: PositionCarte
  /** Sa présentation, ses atouts (« Pourquoi nous choisir ? »), son prix par permis et ce que comprend le tarif. */
  description: string
  atouts: string[]
  tarifs: Partial<Record<PermisCode, number>>
  inclus: string[]
  /** Au moins un accord (agrément du ministère des Transports) est enregistré : badge « Agréée ». */
  agreee: boolean
  /** Saisis dans son profil : sigle, lieu-dit, photo ou vidéo de présentation. */
  sigle?: string
  lieuDit?: string
  mediaPresentation?: { src: string; video: boolean }
  /** Ses horaires d'ouverture, saisis dans son profil (« Lun – Sam : 08h – 18h »). */
  horaires?: string
}

/* --- Inscription en auto-école --------------------------------------------- */

/** Brouillon d'inscription partagé entre les étapes et les pages « Modifier ». */
export type InscriptionDraft = {
  nom: string
  prenom: string
  naissance: string
  sexe: string
  telephone: string
  email: string
  region?: string
  departement?: string
  arrondissement?: string
  ville: string
  quartier: string
  autoEcoleId: string
  permis: PermisCode
  session: string
  pieces: Record<string, boolean>
  /** Fichier joint de chaque pièce (identifiant dans la table `fichiers`). */
  fichiers?: Record<string, string>
}

/* --- Favoris --------------------------------------------------------------- */

/** Un favori : une formation, un établissement, une auto-école ou un permis. */
/** Ce qu'on garde en favori ; `consultant` et `formationConsultant` (une formation d'un consultant) : « Mes consultants ». */
export type FavoriteKind = 'formation' | 'etablissement' | 'auto-ecole' | 'permis' | 'offre' | 'consultant' | 'formationConsultant'

export type Favorite = { id: string; kind: FavoriteKind; folder: string; /** Vignette propre au favori (sinon l'image de l'élément). */ vignette?: string }
/** Un favori enregistré (table `favoris`) : celui d'un compte (`compteId`) ; `id` = `<compte>:<élément>`, `element` : l'identifiant de l'élément gardé. */
export type FavoriEnregistre = Omit<Favorite, 'id'> & { id: string; compteId: string; element: string }

/* --- Comptes ---------------------------------------------------------------- */

/**
 * Le rôle d'un compte : un compte, un type, choisi à l'inscription (demande du
 * client du 2026-12-26). Chaque compte se connecte avec ses identifiants.
 */
export type Role = 'utilisateur' | 'ipes' | 'cfp' | 'autre' | 'entreprise' | 'consultant' | 'administrateur'

/** Ce que l'interface affiche du compte connecté. */
export type Account = {
  role: Role
  name: string
  subtitle: string
  avatar: string
  home: string
  /** L'établissement géré, pour les comptes école. */
  ecoleId?: string
  /** L'entreprise gérée, pour les comptes entreprise. */
  entrepriseId?: string
  /** La fiche du consultant (table `experts`), pour les comptes consultant. */
  consultantId?: string
}

/** Un compte enregistré dans la base (table `comptes`). */
export type Compte = Account & {
  id: string
  /** E-mail de connexion. */
  identifiant: string
  telephone: string
  /** Toujours « Validé » : un compte est actif dès son inscription (décision du 2026-11-27 : pas de validation par YIBOLO). */
  statut: 'Validé'
  /** Profil d'une personne physique (Mon espace › Mon profil), comme dans yibolo-client. */
  civilite?: 'Monsieur' | 'Madame' | 'Mademoiselle'
  prenom?: string
  nom?: string
  nationalite?: string
  naissance?: string
  region?: string
  departement?: string
  arrondissement?: string
  /** La ville, déduite de l'arrondissement. */
  ville?: string
  quartier?: string
  /** Le numéro de téléphone est aussi le numéro WhatsApp. */
  whatsapp?: boolean
  /** Le numéro a été confirmé par le code (OTP) reçu à l'inscription. */
  telephoneVerifie?: boolean
  /** Mot de passe haché : sha256(sel + ':' + mot de passe), en hexadécimal. Chaque compte a le sien (un compte, un type, 2026-12-26). */
  motDePasse?: { sel: string; hash: string }
  /** Une personne invitée dans une école ou une entreprise : l'espace où elle agit (identifiant du compte de l'espace) ; vide : son espace personnel. */
  espaceActif?: string
  /** École en cours d'inscription (canevas « Infos ») : type, sigle, responsable, fonction, adresse précise. */
  typeEtablissement?: TypeEcole
  /** Entreprise en cours d'inscription : ses domaines d'activité et sa taille. */
  domaines?: string[]
  taille?: TailleEntreprise
  /** Consultant en cours d'inscription : titre, années d'expérience, ce qu'il propose, mode d'intervention, langues de travail, présentation. */
  titre?: string
  experience?: string
  prestations?: PrestationConsultant[]
  modes?: ModeIntervention[]
  langues?: string[]
  apropos?: string
  sigle?: string
  responsable?: string
  fonction?: string
  adresse?: string
  /** Comment être prévenu, par sujet (Mon espace › Paramètres). */
  preferencesNotifications?: Partial<Record<SujetNotification, PreferenceNotification>>
  /** Un membre de l'équipe YIBOLO (rôle « administrateur ») : son rôle, son statut et ses réglages dans l'administration. */
  equipe?: MembreEquipe
  /** Inscription (AAAA-MM-JJ) et dernière activité, vues par l'administration. */
  inscritLe?: string
  derniereActivite?: string
}

/* --- Données enregistrées dans la base de test (src/data) ----------------- */
/*
 * Les enregistrements qui portent `etablissementId: '*'` (ou `autoEcoleId: '*'`)
 * sont ceux de la maquette : ils s'affichent pour tous les établissements,
 * comme avant. Ceux créés par les testeurs portent le vrai identifiant.
 */

/** Une ligne du tableau « Gérer les formations » de l'espace pro, calculée à partir d'une formation (pas de table à part). */
export type FormationPro = {
  id: string
  nom: string
  code: string
  filiere: string
  diplome: string
  duree: string
  rentree: string
  /** Un cours de langue (centre linguistique) : ses niveaux CECRL (« A1 → B2 »). */
  niveaux?: string
}

export type SessionAutoEcole = {
  id: string
  /** L'auto-école qui l'organise. */
  autoEcoleId: string
  permis: PermisCode
  debut: string
  horaires: string[]
  duree: string
  places: number
}

/** La réponse de l'établissement (ou de l'auto-école) à un avis. */
export type ReponseAvis = { texte: string; le: string }

/** Qui a écrit l'avis d'un établissement (pastilles de l'onglet Avis, demande du 2026-12-21). */
/** Un point clé d'une école : la clé de son icône et son texte (« Formation de qualité »). */
export type PointCle = { icone: string; texte: string }

export type ProfilAvis = 'etudiant' | 'ancien' | 'entreprise'

export type AvisEtablissement = Avis & { etablissementId: string; reponse?: ReponseAvis; /** Le compte qui l'a écrit (Mon espace › Mes avis). */ compteId?: string; /** Étudiant, ancien étudiant ou entreprise. */ profil?: ProfilAvis }

export type AvisAutoEcole = {
  id: string
  autoEcoleId: string
  /** Le compte qui l'a écrit (Mon espace › Mes avis). */
  compteId?: string
  reponse?: ReponseAvis
  nom: string
  /** Sa date (ISO). */
  le: string
  note: number
  texte: string
  avatar: string
  /** Nombre de « Utile » reçus. */
  utile?: number
  /** Étudiant, ancien étudiant ou entreprise (comme un avis d'établissement, 2026-12-21). */
  profil?: ProfilAvis
}

export type Actualite = {
  id: string
  etablissementId: string
  titre: string
  date: string
  statut: 'Publiée' | 'Brouillon'
  categorie: string
  image: string
  /** Le texte complet, lu dans le détail de l'actualité. */
  texte?: string
  /** La date limite (« 2026-12-06 »), facultative. */
  dateLimite?: string
}

export type DocumentPro = {
  id: string
  etablissementId: string
  /** Le fichier joint (table `fichiers`), pour l'aperçu et le téléchargement. */
  fichierId?: string
  nom: string
  type: string
  categorie: string
  taille: string
  date: string
  statut: string
}

export type QuestionFaq = {
  id: string
  etablissementId: string
  q: string
  r: string
  categorie: string
}

export type UtilisateurPro = {
  id: string
  etablissementId: string
  nom: string
  role: string
  telephone: string
  email: string
  statut: string
  connexion: string
  avatar: string
  vous?: boolean
  /** La personne invitée (son compte YIBOLO) : elle entre dans l'espace depuis « Mes espaces ». */
  compteId?: string
}

/** Une préinscription envoyée depuis la fiche d'une formation. */
export type Preinscription = {
  id: string
  /** Le compte connecté qui l'a envoyée (absent : visiteur). */
  compteId?: string
  formationId: string
  etablissementId: string
  /** Date d'envoi (ISO). */
  envoyeeLe: string
  statut: 'Envoyée' | 'Annulée'
  /** Date d'annulation par le candidat (ISO). */
  annuleeLe?: string
  /** Les champs saisis, tels quels. */
  donnees: Record<string, string>
}

/** Une inscription à un permis, envoyée à une auto-école. */
export type InscriptionAutoEcole = {
  id: string
  /** Le compte connecté qui l'a envoyée (absent : visiteur). */
  compteId?: string
  autoEcoleId: string
  permis: PermisCode
  envoyeeLe: string
  statut: 'Envoyée' | 'Annulée'
  /** Date d'annulation par le candidat (ISO). */
  annuleeLe?: string
  donnees: InscriptionDraft
}

/** Réglages de l'espace pro d'un établissement (Paramètres). */
export type ParametresEtablissement = {
  /** Identifiant de l'établissement. */
  id: string
  valeurs: Record<string, string | boolean>
}

/* --- Données de référence (tables de la base, lues par les écrans) -------- */

/** Chiffres d'un type d'école (annuaire IPES, CFP, Autres). */
export type TypeEcoleInfo = { id: TypeSlug; type: TypeEcole; count: number; filieres: number; diplomes: number; /** « Autre diplôme » de la liste des niveaux. */ autresDiplomes?: number }
/** Nombre affiché sur une tuile de l'annuaire École (`toutes`, `IPES`, `CFP`, `Auto-école`, `Autre`). */
export type TuileAnnuaire = { id: string; count: number }
/** Un diplôme d'un type d'école ; `icone` et `couleur` choisies par l'admin (sinon déduites du nom, `suggestionDiplome`). */
export type DiplomeType = { id: string; typeSlug: TypeSlug; nom: string; count: number; icone?: CleIconeFormation; couleur?: CleCouleurIcone }
/** Une région, avec son pays (« Cameroun » ; la localisation des offres : Pays · Région · Ville). */
export type Region = { id: string; nom: string; chef: string; image: string; pays: string }
export type Ville = { id: string; nom: string; region: string; image: string }
export type Quartier = { id: string; nom: string }
/** Le découpage officiel du Cameroun (repris de yibolo-backend) : région → département → arrondissement. */
export type Departement = { id: string; region: string; nom: string; chefLieu: string }
/** `ville` : la ville de l'arrondissement (« Douala III » → « Douala »). */
export type Arrondissement = { id: string; departement: string; nom: string; ville: string }
/** Un lieu saisi avec la sélection géographique ; la ville se déduit de l'arrondissement. */
export type Lieu = { region: string; departement: string; arrondissement: string; quartier: string }
/** Un album de la galerie d'un établissement (une photo). */
/** Un semestre du programme d'une formation. */
export type SemestreProgramme = { id: string; formationId: string; annee: string; semestre: string; ue: string[]; heures: number }
export type PermisInfo = Permis & { id: PermisCode }
/** Un rôle dans l'équipe d'une organisation ; `pour` : réservé à une école ou à une entreprise (sinon : les deux). */
export type RolePro = { id: string; nom: string; description: string; pour?: 'ecole' | 'entreprise' }
/** Un événement de sécurité d'un compte (connexion, tentative échouée, mot de passe changé). */
export type ActiviteSecurite = { id: string; compteId: string; evenement: 'connexion' | 'echec' | 'motDePasse'; le: string; appareil: string; ok: boolean }

/** D'où vient le visiteur d'une fiche (page précédente dans YIBOLO, sinon lien direct). */
export type ProvenanceVisite = 'annuaire' | 'recherche' | 'favoris' | 'accueil' | 'direct'

/**
 * Ce qui se passe réellement sur les pages publiques d'un établissement, pour
 * ses statistiques : une vue de sa fiche ou d'une formation, un téléchargement
 * de document (décision du 2026-11-25 : vraies données).
 */
export type Evenement = {
  id: string
  etablissementId: string
  type: 'vue' | 'vueFormation' | 'telechargement' | 'vueOffre' | 'vueConsultant' | 'vueEntreprise'
  formationId?: string
  /** Une vue d'offre d'emploi : `etablissementId` porte alors l'identifiant de l'entreprise ; une vue de la page d'un consultant (`vueConsultant`) : celui du consultant ; une vue de la page d'une entreprise (`vueEntreprise`) : celui de l'entreprise. */
  offreId?: string
  documentId?: string
  provenance?: ProvenanceVisite
  /** Quand (ISO). */
  le: string
}
/** Une photo ou une vidéo de la galerie d'un établissement (Profil › Médias) ; `rubrique` : son titre (obligatoire), choisi dans la table `rubriquesGalerie`. */
export type MediaEtablissement = { id: string; etablissementId: string; src: string; video: boolean; rubrique: string }
/** Un titre proposé pour les photos et vidéos d'une galerie (« Campus & bâtiments », « Salles de cours »…). */
export type RubriqueGalerie = { id: string; nom: string; /** « auto-ecole » : un titre pour les galeries des auto-écoles ; absent : pour les établissements. */ pour?: 'auto-ecole' }
export type FormationPopulaire = { id: string; typeSlug: TypeSlug; titre: string; diplome: string; image: string; formationId: string }

/* --- Accueil de l'utilisateur connecté (copie de l'accueil de yibolo-client) --- */

/** Un domaine d'expertise (colonne de gauche, filtre du fil). `id` = slug (« conseil-juridique »). */
/** Un domaine d'activité ; `motsCles` : des métiers et des mots qui le trouvent dans une recherche (« Comptable » → Comptabilité), tenus par l'admin. */
export type DomaineExpertise = { id: string; nom: string; motsCles?: string[] }

/** Ce qu'un consultant propose : des consultations (conseil, audit, accompagnement), des formations (séminaires, conférences, ateliers). */
export type PrestationConsultant = 'consultation' | 'formation'
/** Comment il intervient (images du client) : en ligne, en présentiel (dans ses locaux), sur site (chez le client). */
export type ModeIntervention = 'enLigne' | 'presentiel' | 'surSite'
/** La pièce d'identité d'un consultant. */
export type PieceIdentite = 'cni' | 'passeport' | 'sejour'
/** La vérification d'un consultant par YIBOLO (absente : validé, comme les experts de départ). */
export type StatutConsultant = 'En attente' | 'Validé' | 'Refusé'
/** Un diplôme ou une certification d'un consultant, avec son document (vu seulement par YIBOLO). */
export type DiplomeConsultant = { intitule: string; organisme: string; annee: string; fichierId?: string }

/**
 * Un consultant (expert) : un ou plusieurs domaines d'activité (table
 * `domainesExpertise`). Ceux de départ publient sur le fil de l'accueil ; un
 * consultant inscrit (`compteId`) attend la vérification de ses justificatifs
 * par YIBOLO (`statut`) avant d'être montré.
 */
export type Expert = {
  id: string
  nom: string
  photo: string
  domaines: string[]
  ville: string
  /** Le compte qui le gère (consultant inscrit). */
  compteId?: string
  statut?: StatutConsultant
  /** Un consultant est une personne (décision du 2026-12-07) : civilité et nationalité, comme à l'inscription d'une personne. */
  civilite?: 'Monsieur' | 'Madame' | 'Mademoiselle'
  nationalite?: string
  /** « Consultant en finance et fiscalité ». */
  titre?: string
  /** Années d'expérience (clé de `EXPERIENCES_CONSULTANT`). */
  experience?: string
  /** Ce qu'il propose : consultations, formations. */
  prestations?: PrestationConsultant[]
  /** Son mode d'intervention : en ligne, en présentiel, sur site. */
  modes?: ModeIntervention[]
  /** Paramètres › Encaissement : où YIBOLO lui verse ses gains (Mobile Money). */
  encaissement?: { moyen: MoyenPaiement; compte: string }
  /** Paramètres › Préférences : les valeurs proposées quand il crée un service. */
  preferences?: { duree: number; modes: ModeIntervention[] }
  /** Langues de travail (liste des langues de l'admin). */
  langues?: string[]
  /** « À propos de moi ». */
  apropos?: string
  telephone?: string
  whatsapp?: boolean
  email?: string
  region?: string
  departement?: string
  arrondissement?: string
  quartier?: string
  adresse?: string
  /** Pièce d'identité (type, numéro, fin de validité, document), CV, diplômes et certifications, attestation d'expérience. */
  pieceType?: PieceIdentite
  pieceNumero?: string
  pieceExpiration?: string
  identiteFichierId?: string
  cvFichierId?: string
  diplomes?: DiplomeConsultant[]
  attestationFichierId?: string
  /** NIU et son certificat. */
  niu?: string
  niuFichierId?: string
  /** Inscription, décision de l'équipe YIBOLO (ISO) et motif d'un refus. */
  le?: string
  decideeLe?: string
  decideePar?: string
  motifRefus?: string
}

/* --- Univers Consultation : l'espace du consultant et sa page publique (lots 1 et 2, 2026-12-10) --- */

/** Ce que propose un service : une consultation (conseil, audit…), une formation (séminaire, conférence, atelier) ou un pack de services. */
export type TypeService = 'consultation' | 'formation' | 'pack'
/** Le type de prestation d'une consultation (images du client). */
export type PrestationService = 'conseil' | 'audit' | 'accompagnement' | 'outils'
/** Le type de prestation d'une demande de consultation : ceux d'une consultation, ou une formation. */
export type PrestationDemande = PrestationService | 'formation'
/** Le format d'une formation. */
export type FormatFormation = 'formation' | 'seminaire' | 'conference' | 'atelier'
/** Le mode de tarification d'une consultation : à l'heure, au forfait (la prestation entière), ou sur devis (prix sur demande). */
export type TarificationService = 'heure' | 'forfait' | 'devis'
/**
 * Un service du consultant, publié tout de suite (pas de brouillon) ; `actif` faux : caché de sa page.
 * Consultation : durée d'une séance, tarif (sauf sur devis), forfait de plusieurs séances.
 * Formation : durée, prix pour le groupe, participants au plus, attestation. Pack : ce qu'il comprend (`livrables`), durée en mois, prix.
 */
export type ServiceConsultant = {
  id: string
  expertId: string
  type: TypeService
  titre: string
  description: string
  /** Identifiant de `domainesExpertise`. */
  domaine?: string
  prestation?: PrestationService
  format?: FormatFormation
  tarification?: TarificationService
  /** En FCFA ; absent pour une consultation sur devis. */
  tarif?: number
  /** Durée en minutes (consultation, formation). */
  duree?: number
  /** Consultation : la durée la plus longue (« 1 à 2 h », 2026-12-23), en minutes ; absente : une seule durée. */
  dureeMax?: number
  /** Durée d'un pack, en mois. */
  dureeMois?: number
  /** Pack : la durée la plus longue (« 1 à 2 mois »), en mois. */
  dureeMoisMax?: number
  forfait?: { seances: number; prix: number }
  /** Pack : ce qu'il comprend (plus de livrables pour une consultation, 2026-12-23). */
  livrables?: string[]
  participants?: number
  attestation?: boolean
  modes: ModeIntervention[]
  /** L'adresse de ses locaux, pour le présentiel. */
  adresse?: string
  actif: boolean
  le: string
}
/** Le niveau d'une expertise. */
export type NiveauExpertise = 'intermediaire' | 'confirme' | 'expert'
export type StatutVerification = 'En attente' | 'Validée' | 'Refusée'
/** Une pièce jointe à une expertise ou un document du consultant : son nom, et son fichier quand il est joint (table `fichiers`). */
export type PieceConsultant = { nom: string; fichierId?: string }
/** Une expertise du consultant, vérifiée par YIBOLO avant de paraître sur sa page. */
export type ExpertiseConsultant = {
  id: string
  expertId: string
  titre: string
  domaine: string
  niveau: NiveauExpertise
  annees: number
  competences: string[]
  description: string
  justificatifs: PieceConsultant[]
  statut: StatutVerification
  motif?: string
  le: string
  decideeLe?: string
}
/** Une expérience professionnelle (page publique, onglet « Expérience »). Mois au format « 2008-01 ». */
export type ExperienceConsultant = { id: string; expertId: string; poste: string; organisation: string; ville: string; debut: string; fin?: string; description: string }
/** Une mission réalisée, montrée sur la page publique (onglet « Réalisations »). */
export type RealisationConsultant = { id: string; expertId: string; titre: string; client: string; /** Le domaine (`domainesExpertise`), un de ceux du consultant (filtre de sa page, 2026-12-23). */ domaine?: string; /** Le type de mission (un type de prestation : conseil, audit, accompagnement, outils, formation). */ prestation?: PrestationDemande; secteur: string; annee: string; description: string; resultats: string[] }
/** Un avis de client sur un consultant (note globale et commentaire), avec sa réponse ; donné à la fin d'un rendez-vous (`rendezVousId`). */
export type AvisConsultant = { id: string; expertId: string; compteId?: string; rendezVousId?: string; missionId?: string; /** L'avis d'un participant à une session de formation. */ inscriptionId?: string; nom: string; avatar: string; note: number; texte: string; service?: string; le: string; reponse?: { texte: string; le: string } }
/** Les disponibilités du consultant (une ligne par consultant, `id` = son identifiant) : jours ouverts (1 = lundi), heures, durée d'un créneau (minutes), délai de réservation et annulation gratuite (heures), jours fermés. */
export type DisponibiliteConsultant = { id: string; jours: number[]; debut: string; fin: string; pause: boolean; creneau: number; delai: number; annulation: number; fermes: string[] }
/** Un document ajouté par le consultant après son inscription (diplôme, attestation…), vérifié par YIBOLO. */
export type DocumentConsultant = {
  id: string
  expertId: string
  type: 'diplome' | 'attestation' | 'agrement' | 'autre'
  intitule: string
  organisme: string
  annee: string
  fichier: PieceConsultant
  statut: StatutVerification
  motif?: string
  le: string
}

/* --- Consultation : demander, réserver, payer ; rendez-vous et salle (lots 3 et 4, 2026-12-10) --- */

/** Le client d'un consultant : une personne, une entreprise, une école ou un autre consultant. */
export type TypeClient = 'personne' | 'entreprise' | 'ecole' | 'consultant'
/** « Mission proposée » : le consultant a répondu par une proposition de mission (`missionId`). */
export type StatutDemande = 'envoyee' | 'acceptee' | 'mission' | 'refusee'
/** L'objectif principal d'une demande (images du client) : un conseil, un audit, un projet accompagné, une équipe formée, autre chose. */
export type ObjectifDemande = 'conseil' | 'audit' | 'projet' | 'equipe' | 'autre'
/** Les résultats attendus d'une demande. */
export type ResultatDemande = 'diagnostic' | 'recommandations' | 'miseEnOeuvre' | 'formation'
/** Une demande de consultation (« Demander une consultation ») : un besoin décrit, sans paiement ; le consultant accepte un créneau ou refuse. */
export type DemandeConsultation = {
  id: string
  reference: string
  clientCompteId: string
  clientNom: string
  clientType: TypeClient
  expertId: string
  serviceId?: string
  /** Domaine de consultation (identifiant de `domainesExpertise`) et type de prestation. */
  domaine?: string
  prestation?: PrestationDemande
  objet: string
  besoin: string
  /** Objectif principal et résultats attendus. */
  objectif?: ObjectifDemande
  resultats?: ResultatDemande[]
  mode: ModeIntervention
  /** Durée estimée (clé de `DUREES_DEMANDE`). */
  duree?: string
  /** Tranche du budget indicatif (clé de `BUDGETS_DEMANDE`). */
  budget?: string
  /** Une mission de plusieurs jours : la période souhaitée (jours « 2026-12-20 ») ; le consultant propose ses dates. */
  periode?: { du: string; au: string }
  /** Une formation pour son équipe : le nombre de participants. */
  participants?: number
  /** Ouverte par le consultant (« En traitement ») : une demande jamais ouverte est « Nouvelle ». */
  vueLe?: string
  /** Une consultation courte : le créneau souhaité (ISO, un seul), choisi dans le calendrier des disponibilités ; vide pour une mission. */
  creneaux: string[]
  pieces: PieceConsultant[]
  statut: StatutDemande
  motif?: string
  rendezVousId?: string
  missionId?: string
  le: string
  repondueLe?: string
}
/** « À payer » : accepté par le consultant, le client paie pour le confirmer ; « Confirmé » : payé ; « Terminé » ; « Annulé ». */
export type StatutRendezVous = 'aPayer' | 'confirme' | 'termine' | 'annule'
/**
 * Une session d'une formation d'un consultant (séminaire, conférence, atelier,
 * formation ; demande du 2026-12-15) : une date, en ligne ou dans un lieu,
 * des places, le prix d'une place. Les personnes et les organisations s'y
 * inscrivent et paient leurs places ; « fermée » : le consultant a fermé les
 * inscriptions. Complète, elle n'accepte plus d'inscription. Pas d'annulation
 * (décision du 2026-12-15).
 */
export type SessionFormation = {
  id: string
  serviceId: string
  expertId: string
  /** Début : le premier jour à l'heure de début (ISO ; « J+12 09:00 » dans les données de départ). */
  quand: string
  /** Fin : le dernier jour à l'heure de fin (ISO ; « J+13 17:00 »). Chaque jour va de l'heure de début à l'heure de fin. */
  fin: string
  mode: Exclude<ModeIntervention, 'surSite'>
  /** Le lieu, en présentiel. */
  adresse?: string
  places: number
  /** Le prix d'une place, en FCFA. */
  prix: number
  statut: 'ouverte' | 'fermee'
  le: string
}

/** Un participant à une session : une personne inscrite sur YIBOLO. */
export type ParticipantFormation = { compteId: string; nom: string }

/** Une inscription à une session de formation : les places payées d'un compte (personne, école, entreprise), une par participant ; une organisation inscrit souvent son équipe. */
export type InscriptionFormation = {
  id: string
  reference: string
  sessionId: string
  serviceId: string
  expertId: string
  compteId: string
  nom: string
  clientType: TypeClient
  /** Le nombre de places : celui des participants. */
  places: number
  /** Les participants, des personnes inscrites sur YIBOLO (retrouvées par leur numéro) : chacune retrouve la session dans « Mes formations » et la rejoint. */
  participants: ParticipantFormation[]
  /** Le prix total : prix d'une place × places. */
  montant: number
  paiementId?: string
  avisId?: string
  le: string
}

/** Le genre d'un rendez-vous proposé en réponse à une demande. */
export type TypeRendezVous = 'consultation' | 'echange' | 'cadrage'
export type RendezVous = {
  id: string
  reference: string
  clientCompteId: string
  clientNom: string
  clientType: TypeClient
  expertId: string
  serviceId?: string
  demandeId?: string
  titre: string
  /** Début (ISO). */
  quand: string
  /** Durée en minutes. */
  duree: number
  mode: ModeIntervention
  /** Présentiel : l'adresse du consultant ; sur site : celle du client. */
  adresse?: string
  montant: number
  /** Un point d'étape d'une mission (rien à payer). */
  missionId?: string
  statut: StatutRendezVous
  paiementId?: string
  message?: string
  /** Le genre de rendez-vous proposé par le consultant : une consultation (payée), une réunion d'échange ou de cadrage de mission (gratuites). */
  type?: TypeRendezVous
  /** Le message du consultant joint à son invitation. */
  invitation?: string
  /** Les notes privées du consultant (salle de consultation). */
  notes?: string
  avisId?: string
  /** Qui a annulé : le client, le consultant, ou l'équipe YIBOLO (remboursement). */
  annulePar?: 'client' | 'consultant' | 'yibolo'
  motifAnnulation?: string
  le: string
}
export type MoyenPaiement = 'mtn' | 'orange' | 'carte'
/** Un paiement simulé (aucun argent n'est débité) : YIBOLO prélève 10 % (`commission`). */
export type PaiementConsultation = {
  id: string
  reference: string
  clientCompteId: string
  clientNom: string
  expertId: string
  /** Un rendez-vous payé, une étape d'une mission (`missionId`, `etapeId`), ou une place à une session de formation (`inscriptionId`). */
  rendezVousId?: string
  inscriptionId?: string
  missionId?: string
  etapeId?: string
  libelle: string
  montant: number
  commission: number
  moyen: MoyenPaiement
  /** Le numéro ou la carte, masqué (« +237 6•• •• 34 56 », « •••• 4242 »). */
  compte: string
  statut: 'paye' | 'rembourse'
  le: string
  rembourseLe?: string
}
/** Un message de la salle de consultation (conversation), avec un document partagé éventuel. */
/** Un message de la salle de consultation (`rendezVousId`) ou d'une mission (`missionId`), avec un document partagé éventuel. */
export type MessageConsultation = { id: string; rendezVousId?: string; missionId?: string; /** Les échanges d'un entretien d'embauche (Emploi). */ entretienId?: string; /** Les échanges d'une candidature (« Contacter l'entreprise », 2026-12-28). */ candidatureId?: string; /** Les échanges d'une session de formation en ligne. */ sessionId?: string; auteurCompteId: string; auteurNom: string; texte: string; piece?: PieceConsultant; le: string; /** Supprimé pour tout le monde par son auteur (2026-12-29) : « Ce message a été supprimé » à sa place. */ supprimeLe?: string; /** La réponse à un autre message (citation, comme WhatsApp). */ reponseA?: string }

/* --- Consultation : la mission, le devis comparatif, les retraits (lots 5 à 7, 2026-12-10) --- */

/**
 * Une mission : la proposition du consultant (« Proposer une mission », en
 * réponse à une demande, ou un devis comparatif choisi) ; acceptée, elle tient
 * lieu de convention. « Proposée » → « Modification demandée » ou « Refusée »,
 * ou « En cours » (l'étape 1 est payée) → « Fin à confirmer » (le consultant
 * l'a marquée terminée) → « Terminée » (le client confirme, puis évalue).
 */
export type StatutMission = 'proposee' | 'modification' | 'refusee' | 'enCours' | 'aConfirmer' | 'terminee'
/** Une étape payée à son tour (montant, échéance « 2026-12-20 ») ; payée : `paiementId`. */
export type EtapeMission = { id: string; titre: string; montant: number; echeance: string; paiementId?: string }
/** Un livrable déposé par le consultant : à valider, validé, ou des ajustements demandés (motif). */
export type LivrableMission = { id: string; titre: string; fichier: PieceConsultant; le: string; statut: 'aValider' | 'valide' | 'ajustement'; motif?: string }
/** Un moment de la convention : une version envoyée (avec le résumé des modifications), une modification demandée, un refus, la signature du client. */
export type EvenementConvention = { quoi: 'envoyee' | 'modificationDemandee' | 'refusee' | 'signee'; le: string; version: number; texte?: string }
export type Mission = {
  id: string
  reference: string
  clientCompteId: string
  clientNom: string
  clientType: TypeClient
  expertId: string
  /** La demande (ou la demande de devis) d'où elle vient. */
  demandeId?: string
  devisId?: string
  titre: string
  contexte: string
  objectifs: string[]
  /** Les livrables prévus (la liste de la proposition). */
  livrables: string[]
  etapes: EtapeMission[]
  pieces: PieceConsultant[]
  /** Les livrables déposés. */
  livres: LivrableMission[]
  statut: StatutMission
  /** Ce que le client veut changer (cases cochées, détail, date souhaitée). */
  modification?: { points: string[]; detail: string; souhaitee?: string; le: string }
  /** Le motif du refus du client (une des raisons proposées) et sa précision. */
  refus?: { motif: string; detail?: string }
  /** Le message du consultant quand il marque la mission terminée. */
  messageFin?: string
  /** Clauses spécifiques de la convention (facultatives). */
  clauses?: string
  /** Le message du consultant au client, avec sa proposition. */
  message?: string
  /** Le numéro de la version envoyée (1 au départ ; « Modifier la convention » l'augmente). */
  version?: number
  /** L'historique de la convention : versions envoyées, modification demandée, refus, signature. */
  historique?: EvenementConvention[]
  avisId?: string
  /** Envoi (ou nouvelle version) de la proposition. */
  le: string
  accepteeLe?: string
  termineeLe?: string
  confirmeeLe?: string
}

/**
 * Une demande de devis comparatif (référence « DVC-… ») : la même demande à
 * 3 consultants au plus ; chacun répond par un devis ; le client en choisit un
 * (il tient lieu de convention : une mission commence) et les autres sont prévenus.
 */
export type DemandeDevis = {
  id: string
  reference: string
  clientCompteId: string
  clientNom: string
  clientType: TypeClient
  titre: string
  domaine: string
  prestation: string
  besoin: string
  /** Délai souhaité (clé de `DELAIS_DEVIS`) et budget estimatif (clé de `BUDGETS_DEVIS`). */
  delai: string
  budget?: string
  mode: ModeIntervention
  pieces: PieceConsultant[]
  expertIds: string[]
  statut: 'ouverte' | 'choisie'
  choisi?: string
  missionId?: string
  le: string
}
/** Le devis d'un consultant pour une demande de devis comparatif. */
export type DevisConsultant = {
  id: string
  demandeDevisId: string
  expertId: string
  statut: 'aEnvoyer' | 'envoye' | 'refuse' | 'retenu' | 'nonRetenu'
  montant?: number
  /** Délai de réalisation, en semaines. */
  semaines?: number
  livrables: string[]
  modes: ModeIntervention[]
  message?: string
  envoyeLe?: string
  le: string
}
/** Un retrait des gains d'un consultant (simulé) vers son Mobile Money. */
export type RetraitConsultant = { id: string; expertId: string; montant: number; moyen: MoyenPaiement; compte: string; le: string }

/** Une publication du fil : écrite par un expert (table `experts`) ou par un compte (table `comptes`). */
export type Publication = {
  id: string
  auteurType: 'expert' | 'compte'
  auteurId: string
  /** Facultatif : sans titre, la première phrase du texte en tient lieu. */
  titre?: string
  texte: string
  /** Identifiants de `domainesExpertise`. */
  domaines: string[]
  /** Sujets libres (« ohada », « pme »), sans le #. */
  sujets: string[]
  image?: string
  /** Date de publication (ISO). */
  publieeLe: string
  /** Chiffres de départ ; les j'aime des comptes s'ajoutent (table `jaimes`). */
  jaimes: number
  commentaires: number
  lectures: number
  /** Un brouillon n'est vu que par son auteur. */
  statut: 'publiee' | 'brouillon'
  /** Jointes par l'auteur (consultant) : jusqu'à 4 images ou une vidéo, et un document PDF facultatif. */
  medias?: MediaPublication[]
  /** Dernière modification par l'auteur (ISO) : « modifiée » sous la date. */
  modifieeLe?: string
}

/** Une image, une vidéo (avec son affiche) ou un document PDF joint à une publication. `src` : le fichier (data URL) ou son adresse. */
export type MediaPublication = { type: 'image' | 'video' | 'document'; src: string; nom: string; taille?: number; affiche?: string }

/** Un texte de la base écrit en français et en anglais. */
export type TexteTraduit = { fr: string; en: string }

/** Un bandeau du carrousel de l'accueil connecté. `cible` : où mène son bouton. */
export type BandeauAccueil = { id: string; titre: TexteTraduit; texte: TexteTraduit; action: TexteTraduit; cible: 'ecoles' | 'conseils'; image: string }

/** Une publication mise de côté par un compte (« Mes enregistrés »). */
export type Enregistrement = { id: string; compteId: string; publicationId: string; le: string }

/** Un « J'aime » d'un compte sur une publication. */
export type Jaime = { id: string; compteId: string; publicationId: string }

export type MotifDeSignalement = 'spam' | 'proposHaineux' | 'contenuTrompeur' | 'horsSujet'

/** Un signalement envoyé à la modération. */
export type Signalement = { id: string; compteId: string; publicationId: string; /** Un commentaire signalé (sinon : la publication). */ commentaireId?: string; motif: MotifDeSignalement; precision: string; le: string; traitement?: TraitementSignalement }

/* --- Fichiers, vidéos, notifications, assistance, signalements, commentaires -- */

/** Un fichier joint par un testeur, enregistré dans la base (data URL). */
export type Fichier = { id: string; nom: string; type: string; taille: number; dataUrl: string }
/** Une pièce officielle d'un établissement : aujourd'hui le certificat du NIU (Profil › Agrément & documents). `nom` : fichier envoyé. */
export type PieceEtablissement = { id: string; etablissementId: string; cle?: 'niu'; nom: string; taille: string; statut: 'Validé'; fichierId?: string }
/**
 * Un accord d'un établissement : de création (`nature` « creation ») ou d'ouverture (« ouverture »).
 * Il peut en avoir plusieurs de chaque, délivrés par des autorités différentes (MINESUP, MINEFOP…),
 * chacun avec son document.
 * `autorite` : un sigle de AUTORITES (`shared/utils/accords.ts`) ou le nom saisi pour « Autre ».
 * Dates au format AAAA-MM-JJ ; sans `expireLe`, l'accord n'expire pas.
 */
export type NatureAccord = 'creation' | 'ouverture'
/** Un élément de la nomenclature des formations : secteur › domaine › filière › spécialité › option. */
export type NiveauNomenclature = 'secteur' | 'domaine' | 'filiere' | 'specialite' | 'option'
/** L'icône d'un élément de la nomenclature, choisie par l'admin (liste : `ICONES_FORMATIONS`, `shared/utils/iconesFormations.ts`). */
export type CleIconeFormation =
  | 'gestion' | 'comptabilite' | 'commerce' | 'economie' | 'rh' | 'droit' | 'communication' | 'informatique' | 'reseaux' | 'bureautique'
  | 'sante' | 'biologie' | 'chimie' | 'hotellerie' | 'btp' | 'electricite' | 'mecanique' | 'thermique' | 'petrole' | 'genie'
  | 'agriculture' | 'environnement' | 'eau' | 'arts' | 'beaute' | 'sport' | 'education' | 'soutien' | 'langues' | 'diplome' | 'distinction' | 'certificat' | 'general'
/** La couleur de la pastille d'une icône, choisie par l'admin (`COULEURS_ICONES`). */
export type CleCouleurIcone = 'bleu' | 'violet' | 'turquoise' | 'orange' | 'vert' | 'rose' | 'ambre' | 'gris'
/** `icone`, `couleur` : celles que l'équipe YIBOLO a choisies ; sinon le site les déduit du nom (`suggestionFormation`). */
export type ElementNomenclature = { id: string; niveau: NiveauNomenclature; nom: string; parentId?: string; icone?: CleIconeFormation; couleur?: CleCouleurIcone }

export type AccordEtablissement = {
  id: string
  etablissementId: string
  nature: NatureAccord
  autorite: string
  numero: string
  delivreLe: string
  expireLe?: string
  fichierId?: string
  nomFichier?: string
  taille?: string
  /** Envoyé ou changé par l'établissement, pas encore vérifié par l'équipe YIBOLO (sans ce champ : vérifié). */
  aVerifier?: boolean
  /** La correction demandée par l'équipe YIBOLO, et quand (horodatage ISO). */
  correction?: string
  correctionLe?: string
}
/** Une vidéo (présentation ou galerie) d'un établissement ou d'une auto-école ; `cibleId` '*' : pour tous. */
/** Une notification de la cloche pour un compte. */
export type NotificationCompte = { id: string; compteId: string; type: SujetNotification; titre: string; texte: string; /** Quand elle est arrivée (ISO), affichée « il y a 2 h » dans la langue choisie. */ le: string; lu: boolean; /** La page qu'elle ouvre. */ vers?: string }

/** Le sujet d'une notification : préinscription, permis, réponse à un avis, réponse à un commentaire, nouveauté YIBOLO, réponse à une candidature, profil professionnel. */
export type SujetNotification = 'preRegistration' | 'session' | 'review' | 'message' | 'info' | 'candidature' | 'profilPro' | 'offre' | 'consultation'

/** Les canaux choisis pour un sujet (Paramètres › Notifications). */
/** Ce qu'un compte reçoit en plus de l'application (une notification arrive toujours dans l'application). */
export type PreferenceNotification = { sms: boolean; email: boolean }
/** Les sujets dont une école est prévenue (espace pro › Paramètres › Notifications). */
export type SujetNotificationEcole = 'avis' | 'assistance'
/** Une demande envoyée au support (« Assistance YIBOLO »). */
/** Une demande à l'assistance YIBOLO (page Aide et contact, bulle d'aide, espace pro). */
export type DemandeAssistance = {
  id: string
  compteId: string
  sujet: string
  message: string
  envoyeeLe: string
  /** « Envoyée » à l'arrivée (« Nouvelle »), « En cours » dès qu'un membre de l'équipe l'a ouverte (« Lue »), « Traitée » une fois répondue. */
  statut: 'Envoyée' | 'En cours' | 'Traitée'
  /** Le membre de l'équipe qui l'a ouverte le premier (ou rouverte). */
  luePar?: string
  /** Le nom et l'e-mail ou le téléphone saisis (visiteur compris). */
  nom?: string
  contact?: string
  /** La réponse de l'équipe YIBOLO (envoyée par e-mail ou SMS). */
  reponse?: { texte: string; le: string; par: string }
}

/**
 * Un message de la bulle d'aide. `conversation` : le compte connecté
 * (`compte:<id>`) ou le navigateur d'un visiteur (`visiteur:<id>`).
 * `assistant` : la réponse tout de suite (questions fréquentes) ; sans
 * réponse, `question` garde la question, reprise dans le formulaire de
 * l'assistance (« Écrire à l'assistance YIBOLO »).
 */
export type MessageAssistance = { id: string; conversation: string; auteur: 'moi' | 'assistant'; texte: string; le: string; question?: string }
/** Le signalement d'un avis. */
export type SignalementAvis = { id: string; avisId: string; cible: 'etablissement' | 'auto-ecole' | 'talent'; compteId?: string; motif: string; le: string; traitement?: TraitementSignalement }
/** Un commentaire sous une publication de l'accueil. */
export type Commentaire = {
  id: string
  publicationId: string
  /** Une réponse : le commentaire auquel elle répond (un seul niveau, comme yibolo-client). */
  parentId?: string
  compteId: string
  auteur: string
  avatar: string
  texte: string
  le: string
  /** Date de la dernière modification (ISO) : « Modifié ». */
  modifieLe?: string
  /** Supprimé par son auteur alors qu'il avait des réponses : « Ce commentaire a été supprimé ». */
  supprime?: boolean
}
/** Le libellé d'un sujet de publication (« creation-entreprise » → « Création d’entreprise »). */
export type SujetPublication = { id: string; nom: string }
/** Une publication ouverte par un compte : une vue, comptée une seule fois par compte. */
export type Lecture = { id: string; compteId: string; publicationId: string; le: string }

/** Un point sur la carte (degrés). */
export type PositionCarte = { lat: number; lng: number }

/* --- Administration ------------------------------------------------------- */

/** Les canaux choisis pour un sujet de notification (Paramètres › Notifications). */
export type CanauxNotification = { email: boolean; sms: boolean }

/** Préférences d'affichage d'un administrateur (Paramètres › Préférences). */
export type PreferencesAffichage = { periode: '7' | '30' | '182' | '365'; lignes: number; export: 'csv' | 'pdf' }

/** Une ligne de l'activité de sécurité d'un administrateur. `quand` : « 27 nov. 2026, 14:48 ». */
export type ActiviteSecuriteAdmin = { id: string; type: 'motDePasse' | 'deuxFacteursActivee' | 'deuxFacteursDesactivee'; quand: string }

/** La place d'un compte dans l'équipe YIBOLO : super administrateur ou administrateur, statut (« Actif », « Invitation envoyée », « Désactivé ») et réglages. */
export type MembreEquipe = {
  role: 'super' | 'admin'
  statut: string
  derniereConnexion: string
  doubleAuthentification?: boolean
  /** Canaux par sujet de notification (clé : id de `preferencesNotifications`). */
  notifications?: Record<string, CanauxNotification>
  preferences?: PreferencesAffichage
  activiteSecurite?: ActiviteSecuriteAdmin[]
}

/* --- Administration : les vues et les tables de l'équipe YIBOLO ----------- */


/** Statut d'un compte vu par l'administration. */
export type StatutCompte = 'Actif' | 'Suspendu'

/** Une personne physique inscrite sur YIBOLO. Dates : AAAA-MM-JJ, ou texte de la maquette pour les 10 premières. */
export type Personne = { id: string; nom: string; telephone: string; ville: string; inscritLe: string; statut: StatutCompte; derniereActivite: string }

/** Statut posé par l'administration sur un établissement, une auto-école, un consultant ou une entreprise. */
export type StatutDeCompte = { id: string; statut: StatutCompte; motif?: string; duree?: string; le?: string; par?: string }




/** Un membre de l'équipe YIBOLO tel que l'administration l'affiche : un compte de rôle « administrateur » (table `comptes`), lu par `versAdministrateur`. */
export type Administrateur = {
  id: string
  nom: string
  role: 'super' | 'admin'
  email: string
  telephone: string
  statut: string
  derniereConnexion: string
  motDePasse: { sel: string; hash: string }
  doubleAuthentification?: boolean
  photo?: string
  /** Canaux par sujet de notification (clé : id de `preferencesNotifications`). */
  notifications?: Record<string, CanauxNotification>
  preferences?: PreferencesAffichage
  activiteSecurite?: ActiviteSecuriteAdmin[]
}

/** Un message envoyé automatiquement par la plateforme. */
export type MessageAutomatique = 'suspension' | 'masque' | 'reactivation'

/** Les réglages de la plateforme (Paramètres › Plateforme) : une seule ligne, `id: 'plateforme'`. */
export type ParametresPlateforme = {
  id: string
  assistance: { nom: string; email: string; telephone: string; horaires: string }
  messages: Record<MessageAutomatique, string>
  /** `null` : les motifs des signalements reçus. */
  motifs: string[] | null
}

/** Une ligne du journal d'activité de l'équipe. */
export type EntreeJournal = { id: string; quand: string; qui: string; action: string; objet: string; ton: 'gray' | 'blue' | 'green' | 'red' | 'amber' }

/** Une ligne de l'historique d'un compte (connexion, modification, sanction…). */
export type EntreeHistorique = { id: string; compteId: string; icone: string; texte: string; detail: string }

/** Un univers ou un type de compte qu'on ouvre quand il est prêt. */
export type Fonctionnalite = { id: string; nom: string; texte: string; etat: 'prep' | 'test' | 'ouvert'; misAJour: string }

/** Un sujet de notification de l'administrateur. */
export type PreferenceNotificationAdmin = { id: string; nom: string; aide: string }

/** Un chiffre du jour (statistiques). */
export type StatistiqueJournaliere = { id: string; date: string; visites: number; vuesEcole: number; lectures: number; visitesFil: number }

/** D'où viennent les visites (part du site, part de la fiche d'une école). */
export type SourceVisites = { id: string; nom: string; partSite: number; partEcole: number }

export type StatutModeration = 'Visible' | 'Masqué' | 'Masquée'
export type AvisAModerer = { id: string; auteur: string; cible: string; note: number; texte: string; quand: string; statut: StatutModeration }
export type CommentaireAModerer = { id: string; auteur: string; publication: string; texte: string; quand: string; statut: StatutModeration }
export type ContenuEcole = { id: string; type: string; titre: string; etablissement: string; quand: string; statut: StatutModeration }

/** Un signalement fait par le public (menu « … »). `statut` : à traiter, ou la décision prise. */
export type SignalementAdmin = { id: string; type: string; contenu: string; auteur: string; motif: string; nombre: number; quand: string; statut: string; traitePar?: string }

/**
 * La modération d'un contenu par l'équipe YIBOLO : un avis, un commentaire, une
 * publication ou un contenu d'école masqué. `id` : « <table>:<id du contenu> »
 * (« avisEtablissements:avis-ipc-1 »). Un contenu sans ligne ici est visible.
 */
export type Moderation = { id: string; statut: 'Masqué'; motif: string; le: string; par: string }

/** La décision de l'équipe sur un signalement : traité (masqué, sans suite…), par qui et quand. */
export type TraitementSignalement = { statut: string; par: string; le: string }

/* --- Emploi : entreprises, offres d'emploi, candidatures ------------------- */

/** Une entreprise est validée par l'équipe YIBOLO avant de publier ses offres (décision du 2026-12-02). */
export type StatutEntreprise = 'En attente' | 'Validée' | 'Refusée'
/** Le nombre d'employés (libellés : emploi, tailles.<clé>). */
export type TailleEntreprise = '1-10' | '11-50' | '51-200' | '201-500' | '500+'

/** Une entreprise (table `entreprises`), gérée par un compte de rôle « entreprise ». */
export type Entreprise = {
  id: string
  nom: string
  sigle?: string
  /** Ses domaines d'activité, un ou plusieurs (liste « Domaines d'activité » tenue par l'admin, table `domainesExpertise`). */
  domaines: string[]
  taille: TailleEntreprise
  responsable?: string
  fonction?: string
  telephone: string
  whatsapp?: boolean
  /** Ses autres numéros (« une entreprise peut avoir plusieurs numéros », 2026-12-15). */
  autresTelephones?: string[]
  email: string
  region: string
  departement?: string
  arrondissement?: string
  ville: string
  quartier: string
  adresse?: string
  /** Sa position exacte sur la carte (Profil › Coordonnées) ; sans elle, la carte montre son quartier. */
  position?: PositionCarte
  logo?: string
  /** Sa bannière (photo large) : en haut de ses offres, de son profil et de sa fiche dans l'admin. */
  banniere?: string
  /** Sa description courte : une phrase sous son nom, sur sa page publique (160 caractères au plus ; demande du 2026-12-24). */
  description?: string
  /** « À propos de l’entreprise » : sa présentation, sur sa page publique et ses offres. */
  presentation?: string
  anneeCreation?: string
  siteWeb?: string
  /** Registre du commerce : numéro, date d'immatriculation (AAAA-MM-JJ), extrait (table `fichiers`). */
  rccm: string
  dateRccm: string
  rccmFichierId?: string
  niu: string
  niuFichierId?: string
  /** Justificatif d'adresse de l'entreprise (table `fichiers`). */
  adresseFichierId?: string
  /** Pièce d'identité du représentant légal (table `fichiers`). */
  representantFichierId?: string
  statut: StatutEntreprise
  /** Validation ou refus par l'équipe YIBOLO : quand, par qui, pourquoi (refus). */
  decideeLe?: string
  decideePar?: string
  motifRefus?: string
  /** Inscription (horodatage ISO). */
  le: string
}

/**
 * Une candidature commencée et pas encore envoyée (« Enregistrer et terminer
 * plus tard », image du client, 2026-12-29 ; table `brouillonsCandidature`,
 * ligne `<compte>:<offre>`) : sa lettre, l'heure de l'enregistrement et, si la
 * personne l'a choisi, le jour où elle veut qu'on lui rappelle de la reprendre.
 * Rien n'est transmis à l'entreprise.
 */
export type BrouillonCandidature = { id: string; compteId: string; offreId: string; lettre: string; /** Horodatage ISO. */ le: string; /** « Me rappeler de reprendre » (AAAA-MM-JJ). */ rappel?: string }

/** Les trois types d'offre de YIBOLO (images du client, demande du 2026-12-15) : un emploi, un stage, un contrat d'apprentissage. */
export type TypeContrat = 'Emploi' | 'Stage' | 'Apprentissage'
/** Le contrat d'une offre « Emploi » (« Type de contrat / d’emploi », image du client) : CDI ou CDD (avec sa durée) ; rien d'autre (2026-12-15). */
export type TypeEmploi = 'CDI' | 'CDD'
/** Ce que coûte un apprentissage à l'apprenti : il paie, ou c'est gratuit (pas de rémunération, demande du 2026-12-05). */
export type FinancementApprentissage = 'payant' | 'gratuit'
export type ModeTravail = 'site' | 'hybride' | 'teletravail'
export type NiveauEtudes = 'aucun' | 'bepc' | 'bac' | 'bac2' | 'licence' | 'master' | 'doctorat'

/** Une offre d'emploi (table `offres`) : publiée tout de suite, fermée par l'entreprise ou à sa date limite. */
export type Offre = {
  id: string
  entrepriseId: string
  titre: string
  /** Les domaines du poste, un ou plusieurs, choisis parmi tous les domaines d'activité de YIBOLO (table `domainesExpertise`), pas seulement ceux de l'entreprise. */
  domaines: string[]
  /** Les filières de formation qui mènent au poste (identifiants de la nomenclature des formations, niveau « filière » ; facultatives : un poste n'en a pas toujours). */
  filieres?: string[]
  /** Postes ouverts (places, pour un apprentissage). */
  postes: number
  contrat: TypeContrat
  /** Le contrat d'une offre « Emploi » (CDI par défaut). */
  typeEmploi?: TypeEmploi
  /** Durée d'un CDD, d'un stage ou d'un apprentissage, en mois. */
  dureeMois?: number
  mode: ModeTravail
  region: string
  departement?: string
  arrondissement?: string
  ville: string
  quartier?: string
  /** Salaire mensuel en FCFA ; sans salaire, rien ne s'affiche. */
  salaireMin?: number
  salaireMax?: number
  description: string
  missions: string[]
  /** « Profil recherché » : les points que l'entreprise écrit elle-même, un par ligne (« Formation technique. », « Rigueur et esprit d’équipe. ») ; plus de niveau, d'expérience, de langues, de diplômes ni de permis à choisir (demande du 2026-12-24). */
  profil: string[]
  competences: string[]
  /** Date limite (AAAA-MM-JJ) : l'offre se ferme seule ce jour-là. */
  dateLimite: string
  /* Apprentissage (demande du 2026-12-05) : un métier appris dans l'entreprise, souvent payé par l'apprenti. */
  /** Payant ou gratuit pour l'apprenti. */
  financement?: FinancementApprentissage
  /** Coût payé par l'apprenti, en FCFA, pour toute la formation ou par mois (`coutPar`). */
  cout?: number
  coutPar?: 'formation' | 'mois'
  /** Début de l'apprentissage (AAAA-MM-JJ). */
  dateDebut?: string
  /** Pièces demandées en plus du CV (facultatif pour un apprentissage). */
  lettre: boolean
  diplomes: boolean
  /** Fermée par l'entreprise (elle peut la rouvrir). */
  fermee?: boolean
  /** Publication (horodatage ISO). */
  le: string
}

/* --- Profil professionnel d'une personne (Emploi, décisions du 2026-12-03) --- */

/** Le profil professionnel est vérifié par l'équipe YIBOLO avant d'être montré aux entreprises. */
export type StatutProfilPro = 'En attente' | 'Validé' | 'Refusé'
export type DisponibiliteEmploi = 'immediate' | 'unMois' | 'troisMois' | 'enPoste'
export type NiveauLangue = 'debutant' | 'intermediaire' | 'courant' | 'maternelle'

/** Un diplôme ou une certification : l'entreprise en voit le nom, jamais le document (vu seulement par YIBOLO). */
export type DiplomePro = {
  id: string
  type: 'diplome' | 'certification'
  intitule: string
  etablissement: string
  niveau?: NiveauEtudes
  annee: string
  fichierId?: string
  /** Nom du fichier joint (affiché). */
  fichierNom?: string
}

/** Une expérience : emploi, stage ou apprentissage. Dates au format AAAA-MM. */
export type ExperiencePro = {
  id: string
  poste: string
  entreprise: string
  ville: string
  contrat?: TypeContrat
  debut: string
  /** Sans fin : poste occupé aujourd'hui. */
  fin?: string
  description?: string
}

/**
 * Une pièce du dossier du candidat (« Ajouter mes justificatifs », image du
 * client, 2026-12-28) : un diplôme ou une formation (obligatoire), un
 * certificat ou une attestation, une preuve d'expérience. Vue seulement par YIBOLO.
 */
export type CategorieJustificatif = 'identite' | 'diplome' | 'certificat' | 'experience'
export type JustificatifPro = {
  id: string
  categorie: CategorieJustificatif
  fichierId: string
  nom: string
  taille: number
  /** Vérifié par YIBOLO (marqué quand l'équipe valide le profil) : il ne se retire ni ne se remplace plus. */
  verifie?: boolean
  /** La formation (diplôme, certification) ou l'expérience qu'il justifie, jointe en l'ajoutant (2026-12-30). */
  pour?: string
}

/** Une expérience pratique (activité associative, bénévolat, réalisation concrète) ou un projet : deux rubriques à part (2026-12-30). */
export type GenreProjet = 'experience' | 'projet'
/** Une expérience pratique ou un projet (onglet « Parcours et langues ») : son titre et une description facultative. */
export type ProjetPro = { id: string; genre: GenreProjet; titre: string; description?: string }

/**
 * Ce que la personne montre aux entreprises (Mon profil › Confidentialité et
 * visibilité, document du client, 2026-12-28) : le profil lui-même, puis les
 * informations visibles (photo, poste ciblé, compétences, formation,
 * expérience ; vues sans réglage). Le salaire, l'âge et WhatsApp : anciens réglages gardés.
 */
export type VisibiliteProfilPro = {
  profil: boolean
  salaire: boolean
  ageNationalite: boolean
  whatsapp: boolean
  photo?: boolean
  poste?: boolean
  competences?: boolean
  formation?: boolean
  experience?: boolean
  /** « Afficher mon CV » : le CV du profil, téléchargeable par les entreprises (sans valeur : oui ; 2026-12-29). */
  cv?: boolean
  /** « Afficher mes coordonnées » (téléphone, e-mail) aux entreprises validées (sans valeur : oui). */
  coordonnees?: boolean
  /** « Être suggéré(e) à des employeurs pertinents » : dans « Profils suggérés par YIBOLO » (sans valeur : oui). */
  suggere?: boolean
}

/** Le profil professionnel d'une personne (table `profilsPro`, un par compte, `id` = identifiant du compte). */
export type ProfilPro = {
  id: string
  compteId: string
  // 1. Poste recherché
  /** Les métiers ou postes recherchés, un ou plusieurs. */
  metiers: string[]
  /** Un ou plusieurs domaines de la liste « Domaines d'activité » (table `domainesExpertise`). */
  domaines: string[]
  /** Les spécialités, s'il y en a. */
  specialites: string[]
  /** Les filières de la nomenclature des formations (identifiants), comme celles d'une offre (dossier du candidat, 2026-12-28). */
  filieres?: string[]
  /** La photo du profil professionnel (data URL), distincte de celle du compte : sans elle, celle du compte (2026-12-28). */
  photo?: string
  /** Où vit le candidat : son pays et sa ville (dossier du candidat). */
  pays?: string
  ville?: string
  disponibilite: DisponibiliteEmploi
  contrats: TypeContrat[]
  villes: string[]
  /** Mobile dans toute la zone CEMAC (Mon profil › Mobilité). */
  mobiliteCemac?: boolean
  modes: ModeTravail[]
  salaireMin?: number
  salaireMax?: number
  permis: PermisCode[]
  apropos: string
  // 2. Parcours, diplômes et CV
  niveau?: NiveauEtudes
  diplomes: DiplomePro[]
  experiences: ExperiencePro[]
  /** Les expériences pratiques et projets (facultatifs, 2026-12-30). */
  projets?: ProjetPro[]
  competences: string[]
  /** Les outils maîtrisés : logiciels, machines, matériel (« Excel », « Sage », « AutoCAD »), 2026-12-15. */
  outils?: string[]
  langues: { langue: string; niveau: NiveauLangue }[]
  cvFichierId?: string
  cvNom?: string
  /** Les pièces jointes au dossier (« Ajouter mes justificatifs »). */
  justificatifs?: JustificatifPro[]
  /** La référence du dossier, donnée au premier envoi à YIBOLO (« YB-PRO-2026-00158 »). */
  reference?: string
  visibilite: VisibiliteProfilPro
  /** Sans statut : pas encore envoyé à YIBOLO (brouillon). */
  statut?: StatutProfilPro
  /** Dernier envoi à YIBOLO (horodatage ISO). */
  le?: string
  decideeLe?: string
  decideePar?: string
  motifRefus?: string
}

/** L'avis d'une entreprise sur un talent (table `avisTalents`, onglet « Avis » de la fiche d'un talent). */
export type AvisTalent = {
  id: string
  /** Le compte du talent. */
  talentId: string
  entrepriseId: string
  /** Le compte qui l'a écrit. */
  compteId?: string
  /** Le nom de l'entreprise (au moment de l'avis). */
  nom: string
  avatar: string
  /** Sa date (ISO). */
  le: string
  note: number
  texte: string
  /** Nombre de « Utile » reçus. */
  utile: number
}

/** Une langue proposée dans l'Emploi (offres, profil professionnel), tenue par l'admin (Référentiels › Emploi). */
export type LangueEmploi = { id: string; nom: string }

/**
 * La décision de l'entreprise sur une candidature (2026-12-15) : nouvelle,
 * acceptée (son dossier lui plaît : elle programme un entretien), mise en
 * attente, recrutée (après l'entretien), refusée. L'état affiché tient aussi
 * compte de l'entretien (`etatCandidature`).
 */
export type StatutCandidature = 'nouvelle' | 'acceptee' | 'attente' | 'recrutee' | 'refusee' | 'retiree'
/** Une décision de l'entreprise sur une candidature (« Retirée » est le fait du candidat). */
export type DecisionCandidature = Exclude<StatutCandidature, 'retiree'>

/* --- Entretiens d'embauche (images du client, 2026-12-15) --- */

/** Un entretien : proposé par l'entreprise, confirmé (ou décliné) par le candidat, terminé, ou annulé. */
export type StatutEntretien = 'propose' | 'confirme' | 'termine' | 'annule'
/** En ligne sur YIBOLO (on le rejoint depuis la page de l'entretien) ou en présentiel (à une adresse). */
export type FormatEntretien = 'enLigne' | 'presentiel'
/** Le compte rendu interne de l'entreprise : jamais vu par le candidat. */
export type CompteRenduEntretien = { points: string; observations: string; approfondir?: string; suite: 'poursuivre' | 'plusTard'; le: string }
/** Un entretien proposé à un candidat (table `entretiens`) ; sa conversation est dans `messagesConsultation` (`entretienId`). */
export type Entretien = {
  id: string
  candidatureId: string
  offreId: string
  entrepriseId: string
  /** Le compte du candidat (prévenu, il confirme). */
  compteId?: string
  candidatNom: string
  format: FormatEntretien
  /** L'adresse d'un entretien en présentiel. */
  adresse?: string
  /** Le jour et l'heure (ISO). */
  quand: string
  note?: string
  statut: StatutEntretien
  /** Proposition (ou dernière modification), horodatage ISO. */
  proposeLe: string
  confirmeLe?: string
  /** Annulé par l'entreprise, ou décliné par le candidat. */
  annulePar?: 'entreprise' | 'candidat'
  annuleLe?: string
  motif?: string
  termineLe?: string
  compteRendu?: CompteRenduEntretien
}
/** Une candidature à une offre (table `candidatures`). */
export type Candidature = {
  id: string
  offreId: string
  entrepriseId: string
  compteId?: string
  nom: string
  ville?: string
  /** Diplôme ou métier, en une ligne (« Licence CCA »). */
  profil?: string
  message?: string
  pieces: { nom: string; fichierId?: string }[]
  /** Envoyée avec un profil professionnel validé par YIBOLO : mention « Profil vérifié » chez le recruteur. */
  profilVerifie?: boolean
  statut: StatutCandidature
  /** Motif d'un refus, montré au candidat. */
  motif?: string
  /** Envoi (horodatage ISO). */
  le: string
  /** La référence donnée à l'envoi (« YB-CAN-2026-00482 »), document du client (2026-12-28). */
  reference?: string
  /** La lettre de motivation (préremplie à partir du profil, modifiée par le candidat). */
  lettre?: string
  /** Envoyée avec le CV YIBOLO, tiré du profil professionnel vérifié (plus de CV joint à la main). */
  cvYibolo?: boolean
  /** Le jour où l'entreprise a ouvert le dossier (ISO) : l'étape « Dossier consulté » du suivi. */
  vueLe?: string
  /** Faux : le candidat ne veut plus être prévenu des nouvelles de cette candidature (« Notifications activées »). */
  notifications?: boolean
  /** Retirée par le candidat (document du client, pages 8 et 9 ; 2026-12-29) : quand, son motif (facultatif) et son commentaire. */
  retireeLe?: string
  motifRetrait?: MotifRetrait
  commentaireRetrait?: string
}
/** Pourquoi le candidat retire sa candidature (« Retirer ma candidature ? »). */
export type MotifRetrait = 'autreOpportunite' | 'projet' | 'indisponible' | 'autre' | 'nePasPreciser'
