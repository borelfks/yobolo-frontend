/**
 * Toutes les adresses de l'application, à un seul endroit.
 *
 * Chaque lien et chaque bouton de l'interface pointe vers une entrée de ce
 * fichier : il n'y a donc jamais de lien mort, et renommer une adresse se fait
 * en une seule modification. Les adresses restent en français (elles font
 * partie de la maquette) quelle que soit la langue choisie.
 */

/** Ajoute un segment final facultatif (onglet, section) à une adresse. */
const withTab = (base: string, tab?: string) => (tab ? `${base}/${tab}` : base)

export const ROUTES = {
  // -- Pages publiques ------------------------------------------------------
  home: '/',
  /** Le design system (développement seulement) : tous les composants et leurs états. */
  designSystem: '/design-system',
  /** L'accueil d'un compte connecté (fil, raccourcis, offres) : un compte connecté qui ouvre « / » y est mené. */
  accueil: '/accueil',
  /** L'accueil connecté, ouvert sur « Mes enregistrés ». */
  /** Une publication seule, lue comme un article (PublicationPage de yibolo-client) : l'adresse qu'on partage. */
  publication: (id: string) => `/accueil/publications/${encodeURIComponent(id)}`,
  /** L'accueil connecté, filtré sur un sujet (« #ohada »). */
  accueilSujet: (sujet: string) => `/accueil?sujet=${encodeURIComponent(sujet)}`,
  /** La recherche de la barre du haut : le fil de l'accueil connecté filtré sur « q ». */
  accueilRecherche: (q: string) => `/accueil?q=${encodeURIComponent(q)}`,
  consultation: '/consultation',
  /** La liste « Consultation » ouverte sur l'onglet Formations. */
  consultationFormations: '/consultation?vue=formations',
  /** La page publique d'un consultant, avec son onglet (« services », « experience », « realisations », « avis », « publications »). */
  consultant: (id: string, tab?: string) => withTab(`/consultation/consultants/${encodeURIComponent(id)}`, tab),
  /** Demander une consultation (un besoin décrit, sans paiement). */
  demander: (id: string, service?: string, creneau?: string) => {
    const q = [service && `service=${encodeURIComponent(service)}`, creneau && `creneau=${encodeURIComponent(creneau)}`].filter(Boolean).join('&')
    return `/consultation/consultants/${encodeURIComponent(id)}/demander${q ? `?${q}` : ''}`
  },
  /** La salle de consultation d'un rendez-vous en ligne. */
  salle: (rendezVous: string) => `/consultation/salle/${encodeURIComponent(rendezVous)}`,
  /** « Mes consultations » d'une personne ou d'un consultant (comme client) : demandes, rendez-vous, paiements. */
  mesConsultations: '/mes-consultations',
  /** « Mes formations » d'une personne : ses inscriptions aux sessions des formations des consultants (`?rejoindre=<session>` ouvre la session en ligne). */
  mesFormations: '/mes-formations',
  /** Le reçu d'une place payée, dans « Mes formations ». */
  recuFormation: (paiement: string) => `/mes-formations/recu/${encodeURIComponent(paiement)}`,
  /** Le tableau de bord d'une personne : la première page de « Mon compte ». */
  monCompte: '/mon-compte',
  /** « Mes compétences » et « Mon bureau privé » du menu « Mon compte » (2026-12-29). */
  mesCompetences: '/mes-competences',
  bureauPrive: '/bureau-prive',
  /** La page d'une formation d'un consultant : ses sessions, « S’inscrire ». */
  formationConsultant: (service: string) => `/consultation/formations/${encodeURIComponent(service)}`,
  /** Comparer des consultants (3 au plus), côte à côte. */
  comparer: (ids: string[] = []) => `/consultation/comparer${ids.length ? `?ids=${ids.map(encodeURIComponent).join(',')}` : ''}`,
  /** Demander un devis comparatif : la même demande à 3 consultants au plus. */
  devisComparatif: (ids: string[] = []) => `/consultation/devis${ids.length ? `?ids=${ids.map(encodeURIComponent).join(',')}` : ''}`,
  /** L'univers Emploi : la liste des offres pour une personne (l'espace entreprise pour une entreprise). */
  emploi: '/emploi',
  /** La fiche d'une offre d'emploi ; `modalites` : « Modalités de paiement » d'un contrat d'apprentissage payant (2026-12-29). */
  offre: (id: string, tab?: 'modalites') => withTab(`/emploi/offres/${encodeURIComponent(id)}`, tab),
  /** La page publique d'une entreprise : ce qu'elle est et ses offres en cours (images du client, 2026-12-15). */
  entrepriseEmploi: (id: string) => `/emploi/entreprises/${encodeURIComponent(id)}`,
  /** L'entretien d'une candidature, vu par le candidat (`rejoindre` : ouvrir l'appel tout de suite). */
  entretienCandidature: (id: string, rejoindre = false) => `/candidatures/entretiens/${encodeURIComponent(id)}${rejoindre ? '?rejoindre=1' : ''}`,
  /** Les candidatures envoyées par une personne (menu du compte). */
  candidatures: '/candidatures',
  /** « Postuler à cette offre » (document du client, 2026-12-28) : le dossier, puis « verification », puis « envoyee » (« Candidature envoyée ! »). */
  postuler: (offre: string, etape?: 'verification' | 'envoyee' | 'brouillon') => withTab(`/emploi/offres/${encodeURIComponent(offre)}/postuler`, etape),
  /** Le suivi d'une candidature (« Mon compte ») ; « messages » : la conversation avec l'entreprise. */
  /** Le suivi d'une candidature ; `messages` (contacter l'entreprise), `retirer`, puis `conservee` ou `retiree` (document du client, pages 8 et 9). */
  candidature: (id: string, vue?: 'messages' | 'retirer' | 'conservee' | 'retiree') => withTab(`/candidatures/${encodeURIComponent(id)}`, vue),
  mesPublications: '/mes-publications',
  /**
   * Le profil professionnel d'une personne (2026-12-28) : avant l'envoi à YIBOLO, le dossier du candidat,
   * étape par étape : Profil (sans segment), « justificatifs », « verification » ; puis « soumis » (son suivi)
   * et l'espace du profil (document du client, écrans 2 à 2.4) : l'aperçu (sans segment), « modifier »,
   * « pieces » (justificatifs et vérification), « public » (ce que voient les entreprises), « confidentialite ».
   */
  profilPro: (etape?: 'justificatifs' | 'verification' | 'soumis' | 'modifier' | 'pieces' | 'public' | 'confidentialite') => withTab('/profil-professionnel', etape),
  /** « Préparez votre profil candidat » (espace public de l'Emploi, image du client, 2026-12-28) : ce qu'il faut réunir et les trois étapes. */
  preparerProfil: '/emploi/preparer-mon-profil',
  /** Formations en ligne et bibliothèque (cartes de la landing) : pas encore réalisées. */
  courses: '/formations',
  library: '/bibliotheque',
  /** Pied de page de la landing : pas encore réalisés. */
  help: '/aide',
  terms: '/conditions',
  favorites: '/favoris',
  /** Les notifications d'une personne physique : une page à elles. */
  notifications: '/notifications',
  /** Le profil et les paramètres d'une personne physique : des pages à eux (menu du compte). */
  profil: '/profil',
  /** Les paramètres d'une personne, en onglets (`securite`, `preferences`, `compte` ; les notifications d'abord). */
  parametres: (section?: string) => withTab('/parametres', section),
  /** L'espace d'une personne physique (onglets dans l'adresse). */
  espace: (tab?: string) => withTab('/mon-espace', tab),
  /** Le détail d'une préinscription envoyée, dans l'espace personnel. */
  espacePreinscription: (id: string) => `/mon-espace/preinscriptions/${id}`,
  /** Le détail d'une inscription en auto-école, dans l'espace personnel. */
  espaceInscription: (id: string) => `/mon-espace/auto-ecole/${id}`,

  // -- Univers École : IPES, CFP, Autres -------------------------------------
  schools: '/ecoles',
  /** Annuaire d'un type d'école (« ipes », « cfp », « autres »), avec son onglet. */
  schoolType: (type: string, tab?: string) => withTab(`/ecoles/${type}`, tab),
  /** La recherche de la barre du haut pour un visiteur : la page École filtrée sur « q » (toutes les écoles). */
  schoolSearch: (q: string) => `/ecoles?q=${encodeURIComponent(q)}`,
  /** Fiche publique d'un établissement, avec son onglet. */
  school: (type: string, id: string, tab?: string) => withTab(`/ecoles/${type}/etablissement/${id}`, tab),
  schoolReview: (type: string, id: string) => `/ecoles/${type}/etablissement/${id}/avis/nouveau`,
  /** Détail d'une formation, avec son onglet. */
  training: (id: string, tab?: string) => withTab(`/ecoles/formations/${id}`, tab),
  preRegistration: (id: string) => `/ecoles/formations/${id}/preinscription`,

  // -- Univers École : auto-écoles -------------------------------------------
  drivingSchools: '/ecoles/auto-ecoles',
  drivingSchool: (id: string, tab?: string) => withTab(`/ecoles/auto-ecoles/${id}`, tab),
  drivingSchoolReview: (id: string) => `/ecoles/auto-ecoles/${id}/avis/nouveau`,
  /** Fiche d'un permis dans une auto-école, avec son onglet. */
  license: (id: string, code: string, tab?: string) => withTab(`/ecoles/auto-ecoles/${id}/permis/${code}`, tab),
  enrollment: (id: string, code: string) => `/ecoles/auto-ecoles/${id}/permis/${code}/inscription`,
  editEnrollment: (id: string, code: string, section: string) => `/ecoles/auto-ecoles/${id}/permis/${code}/inscription/modifier/${section}`,

  // -- Authentification -----------------------------------------------------
  signIn: '/connexion',
  /** L'administration (équipe YIBOLO). */
  admin: '/admin',
  /** La connexion, puis retour à la page demandée (un visiteur qui ouvre une page réservée aux comptes). */
  signInVers: (retour: string) => `/connexion?retour=${encodeURIComponent(retour)}`,
  signUp: '/inscription',
  /** L'inscription avec le profil Entreprise déjà choisi (« Publier une offre » d'une personne, 2026-12-28). */
  signUpEntreprise: '/inscription?profil=entreprise',
  /** Mot de passe oublié : numéro, code reçu (OTP), nouveau mot de passe. */
  forgotPassword: '/mot-de-passe-oublie',

  // -- Espace professionnel École (IPES, CFP, Autres) -------------------------
  pro: {
    root: '/pro/ecole',
    profile: (tab?: string) => withTab('/pro/ecole/profil', tab),
    trainings: '/pro/ecole/formations',
    newTraining: '/pro/ecole/formations/nouvelle',
    /** « Créer une formation » sur un onglet (`presentation`, `admission`). */
    newTrainingTab: (tab?: string) => withTab('/pro/ecole/formations/nouvelle', tab),
    editTraining: (id: string, tab?: string) => withTab(`/pro/ecole/formations/${id}/modifier`, tab),
    contents: (tab?: string) => withTab('/pro/ecole/contenus', tab),
    publication: (id: string) => `/pro/ecole/contenus/actualites/${id}`,
    statistics: '/pro/ecole/statistiques',
    /** Auto-école : ses permis et ses prix, ses sessions. */
    permis: '/pro/ecole/permis',
    planning: '/pro/ecole/planning',
    settings: (section?: string) => withTab('/pro/ecole/parametres', section),
    inviteUser: '/pro/ecole/parametres/utilisateurs/inviter',
    /** Les consultations de l'école, comme cliente d'un consultant. */
    consultations: '/pro/ecole/consultations',
    /** Ses favoris (formations, établissements, offres, consultants…), dans son espace (2026-12-28). */
    favoris: '/pro/ecole/favoris',
  },

  // -- Espace entreprise (univers Emploi) --------------------------------------
  entreprise: {
    root: '/pro/entreprise',
    profil: (tab?: string) => withTab('/pro/entreprise/profil', tab),
    offres: '/pro/entreprise/offres',
    nouvelleOffre: '/pro/entreprise/offres/nouvelle',
    /** La page d'une offre dans l'espace entreprise : actions, statistiques et candidatures de l'offre. */
    offre: (id: string) => `/pro/entreprise/offres/${encodeURIComponent(id)}`,
    modifierOffre: (id: string) => `/pro/entreprise/offres/${encodeURIComponent(id)}/modifier`,
    /** Les entretiens (onglet `vue` : aConfirmer, aVenir, termines, annules). */
    entretiens: (vue?: string) => (vue ? `/pro/entreprise/entretiens?vue=${vue}` : '/pro/entreprise/entretiens'),
    /** Proposer un entretien, pour une candidature si elle est donnée. */
    nouvelEntretien: (candidature?: string) => (candidature ? `/pro/entreprise/entretiens/nouveau?candidature=${encodeURIComponent(candidature)}` : '/pro/entreprise/entretiens/nouveau'),
    /** La page d'un entretien (`rejoindre` : ouvrir l'appel tout de suite). */
    entretien: (id: string, rejoindre = false) => `/pro/entreprise/entretiens/${encodeURIComponent(id)}${rejoindre ? '?rejoindre=1' : ''}`,
    modifierEntretien: (id: string) => `/pro/entreprise/entretiens/${encodeURIComponent(id)}/modifier`,
    /** Les candidatures, filtrées sur une offre si `offre` est donnée. */
    candidatures: (offre?: string) => (offre ? `/pro/entreprise/candidatures?offre=${encodeURIComponent(offre)}` : '/pro/entreprise/candidatures'),
    /** Les talents : profils professionnels validés et visibles ; la fiche d'un talent (onglets « parcours », « avis »). */
    talents: '/pro/entreprise/talents',
    talent: (id: string, tab?: string) => withTab(`/pro/entreprise/talents/${encodeURIComponent(id)}`, tab),
    statistiques: '/pro/entreprise/statistiques',
    parametres: (section?: string) => withTab('/pro/entreprise/parametres', section),
    inviter: '/pro/entreprise/parametres/utilisateurs/inviter',
    /** Les consultations de l'entreprise, comme cliente d'un consultant. */
    consultations: '/pro/entreprise/consultations',
    favoris: '/pro/entreprise/favoris',
  },

  // -- Espace du consultant (univers Consultation) ----------------------------
  espaceConsultant: {
    root: '/pro/consultant',
    /** Mon profil, avec son onglet (« expertises », « experiences », « realisations », « documents »). */
    profil: (tab?: string) => withTab('/pro/consultant/profil', tab),
    nouvelleExpertise: '/pro/consultant/profil/expertises/nouvelle',
    services: '/pro/consultant/services',
    /** Créer un service : une consultation, une formation (`formation`) ou un pack (`pack`). */
    nouveauService: (type?: 'formation' | 'pack') => (type ? `/pro/consultant/services/nouveau?type=${type}` : '/pro/consultant/services/nouveau'),
    modifierService: (id: string) => `/pro/consultant/services/${encodeURIComponent(id)}/modifier`,
    /**
     * « Sessions de formation » : celles qu'il donne (toutes, ou celles d'une formation : `service`), leurs
     * inscrits, ce qu'elles rapportent ; `rejoindre` ouvre la session en ligne.
     */
    sessions: (service?: string, rejoindre?: string) => {
      const q = new URLSearchParams()
      if (service) q.set('formation', service)
      if (rejoindre) q.set('rejoindre', rejoindre)
      return `/pro/consultant/sessions${q.size ? `?${q}` : ''}`
    },
    /** « Sessions de formation › Formations suivies » : celles où il est inscrit, comme participant. */
    formationsSuivies: '/pro/consultant/sessions/suivies',
    /** Mes disponibilités : dans « Agenda & Rendez-vous » (images du client). */
    disponibilites: '/pro/consultant/agenda/disponibilites',
    /** « Demandes de prestations » : tout ce que les clients demandent, avec ce qui en sort (rendez-vous, missions, devis). */
    demandes: '/pro/consultant/demandes',
    /** Les demandes d'un filtre (« nouvelles », « traitement », « propositions », « confirmees »). */
    demandesEn: (statut: string) => `/pro/consultant/demandes?statut=${statut}`,
    demande: (id: string) => `/pro/consultant/demandes/${encodeURIComponent(id)}`,
    /** L'agenda (« liste » : tous les rendez-vous). */
    agenda: (tab?: string) => withTab('/pro/consultant/agenda', tab),
    rendezVous: (id: string) => `/pro/consultant/agenda/rendez-vous/${encodeURIComponent(id)}`,
    salle: '/pro/consultant/salle',
    /** Une mission, la proposition (en réponse à une demande, ou une nouvelle version) : sous « Demandes de prestations ». */
    mission: (id: string) => `/pro/consultant/demandes/missions/${encodeURIComponent(id)}`,
    proposition: (demande: string) => `/pro/consultant/demandes/${encodeURIComponent(demande)}/proposition`,
    /** « Proposer un rendez-vous » en réponse à une demande (page entière, image du client). */
    proposerRdv: (demande: string) => `/pro/consultant/demandes/${encodeURIComponent(demande)}/rendez-vous`,
    nouvelleVersion: (mission: string) => `/pro/consultant/demandes/missions/${encodeURIComponent(mission)}/proposition`,
    /** Une demande de devis comparatif reçue. */
    devis: (id: string) => `/pro/consultant/demandes/devis/${encodeURIComponent(id)}`,
    clients: '/pro/consultant/clients',
    client: (compte: string) => `/pro/consultant/clients/${encodeURIComponent(compte)}`,
    revenus: '/pro/consultant/revenus',
    facture: (paiement: string) => `/pro/consultant/revenus/facture/${encodeURIComponent(paiement)}`,
    avis: '/pro/consultant/avis',
    statistiques: '/pro/consultant/statistiques',
    favoris: '/pro/consultant/favoris',
    /** Paramètres (« notifications », « encaissement », « preferences »). */
    parametres: (tab?: string) => withTab('/pro/consultant/parametres', tab),
  },
} as const

/** Motifs de la table des routes (src/app/routes), syntaxe de TanStack Router : `$id` paramètre, `{-$tab}` segment facultatif. */
/** La première page d'un compte : l'administration pour l'équipe YIBOLO, l'accueil connecté pour tous les autres. */
export const accueilDuCompte = (c: { role: string }) => (c.role === 'administrateur' ? ROUTES.admin : ROUTES.accueil)

export const ROUTE_PATTERNS = {
  accueil: 'accueil',
  publication: 'accueil/publications/$id',
  espace: 'mon-espace/{-$tab}',
  notifications: 'notifications',
  profil: 'profil',
  offre: 'emploi/offres/$id/{-$tab}',
  entrepriseEmploi: 'emploi/entreprises/$id',
  entretienCandidature: 'candidatures/entretiens/$id',
  postuler: 'emploi/offres/$id/postuler/{-$tab}',
  candidature: 'candidatures/$id/{-$tab}',
  candidatures: 'candidatures',
  mesPublications: 'mes-publications',
  profilPro: 'profil-professionnel/{-$tab}',
  preparerProfil: 'emploi/preparer-mon-profil',
  parametres: 'parametres/{-$section}',
  espacePreinscription: 'mon-espace/preinscriptions/$id',
  espaceInscription: 'mon-espace/auto-ecole/$id',
  schoolType: 'ecoles/$type/{-$tab}',
  school: 'ecoles/$type/etablissement/$id/{-$tab}',
  schoolReview: 'ecoles/$type/etablissement/$id/avis/nouveau',
  training: 'ecoles/formations/$id/{-$tab}',
  preRegistration: 'ecoles/formations/$id/preinscription',
  drivingSchools: 'ecoles/auto-ecoles',
  drivingSchool: 'ecoles/auto-ecoles/$id/{-$tab}',
  drivingSchoolReview: 'ecoles/auto-ecoles/$id/avis/nouveau',
  license: 'ecoles/auto-ecoles/$id/permis/$code/{-$tab}',
  enrollment: 'ecoles/auto-ecoles/$id/permis/$code/inscription',
  editEnrollment: 'ecoles/auto-ecoles/$id/permis/$code/inscription/modifier/$section',
  pro: {
    root: '/pro/ecole',
    profile: 'profil/{-$tab}',
    trainings: 'formations',
    newTraining: 'formations/nouvelle/{-$tab}',
    editTraining: 'formations/$id/modifier/{-$tab}',
    publication: 'contenus/actualites/$id',
    contents: 'contenus/{-$tab}',
    statistics: 'statistiques',
    permis: 'permis',
    planning: 'planning',
    inviteUser: 'parametres/utilisateurs/inviter',
    settings: 'parametres/{-$section}',
  },
  entreprise: {
    root: '/pro/entreprise',
    profil: 'profil/{-$tab}',
    offres: 'offres',
    nouvelleOffre: 'offres/nouvelle',
    offre: 'offres/$id',
    entretiens: 'entretiens',
    nouvelEntretien: 'entretiens/nouveau',
    entretien: 'entretiens/$id',
    modifierEntretien: 'entretiens/$id/modifier',
    modifierOffre: 'offres/$id/modifier',
    candidatures: 'candidatures',
    talents: 'talents',
    talent: 'talents/$id/{-$tab}',
    statistiques: 'statistiques',
    inviter: 'parametres/utilisateurs/inviter',
    parametres: 'parametres/{-$section}',
  },
  consultant: 'consultation/consultants/$id/{-$tab}',
  demander: 'consultation/consultants/$id/demander',
  salle: 'consultation/salle/$id',
  comparer: 'consultation/comparer',
  devisComparatif: 'consultation/devis',
  mesConsultations: 'mes-consultations/{-$tab}',
  mesFormations: 'mes-formations',
  recuFormation: 'mes-formations/recu/$id',
  monCompte: 'mon-compte',
  mesCompetences: 'mes-competences',
  bureauPrive: 'bureau-prive',
  formationConsultant: 'consultation/formations/$id',
  mesConsultationsDetail: 'mes-consultations/$tab/$id',
  /** Les consultations d'une école ou d'une entreprise, dans son espace. */
  consultations: 'consultations/{-$tab}',
  consultationsDetail: 'consultations/$tab/$id',
  /** Les favoris d'une école, d'une entreprise ou d'un consultant, dans son espace. */
  favorisEspace: 'favoris',
  espaceConsultant: {
    root: '/pro/consultant',
    profil: 'profil/{-$tab}',
    nouvelleExpertise: 'profil/expertises/nouvelle',
    services: 'services',
    nouveauService: 'services/nouveau',
    modifierService: 'services/$id/modifier',
    sessions: 'sessions/{-$onglet}',
    /** L'ancienne adresse des sessions d'une formation : la même page, filtrée sur la formation. */
    sessionsFormation: 'services/$id/sessions',
    disponibilites: 'agenda/disponibilites',
    demandes: 'demandes',
    demande: 'demandes/$id',
    agenda: 'agenda/{-$tab}',
    rendezVous: 'agenda/rendez-vous/$id',
    salle: 'salle',
    mission: 'demandes/missions/$id',
    proposition: 'demandes/$id/proposition',
    proposerRdv: 'demandes/$id/rendez-vous',
    nouvelleVersion: 'demandes/missions/$id/proposition',
    devis: 'demandes/devis/$id',
    clients: 'clients',
    client: 'clients/$id',
    revenus: 'revenus',
    facture: 'revenus/facture/$id',
    avis: 'avis',
    statistiques: 'statistiques',
    parametres: 'parametres/{-$tab}',
  },
} as const
