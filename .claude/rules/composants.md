# Composants : toujours, à 4 niveaux

| Niveau | Où | Rôle |
|---|---|---|
| **1. Briques** | `src/shared/shadcn/` | composants shadcn/ui (Radix) habillés comme le canevas. Aucune logique métier. |
| **2. Blocs** | `src/shared/blocs/` | assemblent des briques ; génériques (chargement, états, en-tête de page, tableau de données…). |
| **3. Métier** | `src/modules/<univers>/<partie>/components/` | connaissent les données d'une partie (carte d'établissement, ligne de signalement…). |
| **4. Pages** | `src/modules/<univers>/<partie>/pages/` | lisent les données et **assemblent** ; pas de mise en forme propre. |

## Briques (`src/shared/shadcn/`)
| Besoin | Composant |
|---|---|
| Bouton, lien en forme de bouton | `Button` (`default`, `secondary`, `outline`, `destructive`, `destructive-solid`, `ghost`, `link`, `link-muted` ; tailles `sm` 32, `md` 36, `default` 40, `lg` 44, `icon`, `icon-sm` ; `loading` ; `asChild` pour un lien ; `default` désactivé : gris, pas bleu pâli) |
| Statut | `Badge` (`blue`, `green`, `gray`, `amber`, `red`, `violet`, `solid`, `solid-green`, `outline` ; type d'une école sur sa photo : `solid`, `solid-violet`, `solid-pink`, `solid-orange`, `solid-teal`) |
| Puces de filtre ou de choix | `ToggleGroup` + `ToggleGroupItem` (`variant="outline"`) |
| Champs | `Label`, `Input`, `Textarea`, `Select…` (`SelectTrigger size="lg"` : 48 px), `Checkbox`, `RadioGroup…`, `Switch` ; liste avec recherche : `Command` (+ `Popover`) |
| Choix en carte · choix court en case | `RadioGroupCard` (profil, type d'établissement) · `RadioGroupOption` (civilité) dans un `RadioGroup` |
| Onglets | `Tabs…` (état local) ; onglets dans l'adresse : classes `tabTriggerClasses` sur des liens |
| Fil d'Ariane · pagination | `Breadcrumb…` · `Pagination…` |
| Menus · fenêtres · tiroir | `DropdownMenu…` · `Dialog…`, `AlertDialog…` (confirmation) · `Sheet…` |
| Infobulle · bulle | `Tooltip…` · `Popover…` |
| Carte · tableau · séparateur | `Card…` · `Table…` · `Separator` |
| Avatar · progression · squelette | `Avatar…` · `Progress` · `Skeleton` |
| Graphiques | `ChartContainer`, `ChartTooltip`… (recharts) avec `ChartConfig` ; couleurs `var(--color-chart-1…5)` |
| Accordéon · défilement | `Accordion…` (`AccordionTrigger niveau` : titre h2 ou h3) · `ScrollArea` |
| Messages éphémères | `toast` de **sonner** (`toast.success/error/warning/info/promise`) ; le `Toaster` est déjà posé |

## Blocs (`src/shared/blocs/`)
| Besoin | Composant |
|---|---|
| Indicateur de chargement | `Spinner` (sm, md, lg), `PageSpinner`, `SpinnerOverlay` (voile sur un bloc) |
| Squelettes | `SkeletonZone` (annonce le chargement), `SkeletonText`, `SkeletonPageHeader`, `SkeletonStats`, `SkeletonCard`, `SkeletonList`, `SkeletonTable` |
| Attendre des données et attraper leurs erreurs | `ChargementDonnees` (fallback = squelette) |
| Liste vide · bloc en erreur | `EmptyState` · `ErrorState` (« Réessayer ») |
| Page message (404, erreur, hors connexion, accès refusé) | `MessagePage` |
| Bandeau hors connexion | `BandeauHorsLigne` (déjà posé) |
| Logo | `MarqueYibolo` : **exactement le logo de la landing** (carré bleu 24 px, « Yibolo » en Geist, devise « Apprendre · Évoluer · Réussir » dessous à partir de `sm` ; `surFonce` sur fond sombre, `suffixe` pour un badge), `SymboleYibolo` (`Marque.tsx`, jetons `marque`). Le même dans yibolo-admin ; seule la landing gelée garde sa copie `LandingLogo` |
| Cadre de connexion (formulaire à gauche, photo à droite ; front et admin) | `CadreConnexion` (`logo`, `retour` facultatif, `photo`, `titre`, `points`) |
| Un menu latéral (espaces pro, « Mon compte ») : carte de 240 px collante à gauche, tiroir « ☰ » sur téléphone ; ses rubriques avec icône | `CadreLateral`, `NavLaterale` (`MenuLateral.tsx`) ; `CadrePro` et `CadreCompte` s'en servent |
| Pages de compte (le menu latéral des espaces pro, demande du 2026-12-15) | `CadreCompte`, `CarteCompte` (`danger`), `EnTeteCompte`, `PucesCompte`, ligne d'une liste `LigneCompte` (favori, candidature), astuce `AstuceCompte` (`CadreCompte.tsx`) ; le menu « Mon compte » d'une personne : `CadreMonCompte` (`modules/compte/auth/components/`) |
| Photos et vidéos en grand | `VisionneuseMedias` (`Visionneuse.tsx`) |
| Les graphiques du tableau de bord d'une personne (activité, dépenses, candidatures par état, complétude du profil) | `GraphiqueActivite`, `GraphiqueDepenses`, `GraphiqueCandidatures`, `GraphiqueProfil` (`modules/compte/mon-espace/components/GraphiquesTableau.tsx`, recharts, couleurs `chart-1` à `chart-3`) |
| Les notifications d'un compte (personne, école, entreprise, consultant ; un seul code) : la liste (Toutes / Non lues, Nouvelles / Plus tôt, « Tout marquer comme lu ») et une notification | `ListeNotifications`, `LigneNotification` (`Notifications.tsx`) |
| Une fiche (site et admin) : carte, titre de carte (`icone` : une icône bleue devant), fait, logo, établissement ou entreprise | `Carte`, `TitreCarte`, `Fait`, `LogoEcole`, `EtablissementDeFormation` (`Fiche.tsx` ; réexportés par leurs anciens fichiers de l'École) |
| Une offre d'emploi (site et admin, un seul code) | `EnTeteOffre` (poste, entreprise, lieu, type, mode, postes, publication, domaines ; `children` selon le lecteur), `CorpsOffre` (rubriques et conditions de l'offre), `LimiteOffre` (`Offre.tsx`, textes `candidat`) |
| Des rubriques avec leur icône : en cartes ou dans une carte sur ordinateur, pliables sur téléphone (page d'une entreprise, d'une offre) | `RubriquesPliables` (`RubriquesPliables.tsx`, `disposition` : `cartes` ou `liste`, `ouvertes` : celles ouvertes au départ sur téléphone) ; une carte verte (« Aide YIBOLO », « Profil et compétences vérifiés »), pliable sur téléphone : `CarteVerte` |
| Les liens d'une fiche publique ouverte dans l'admin (aperçu) | `PrefixeLiens` (`shared/ui/PrefixeLiens.tsx`) : `Lien` et `LienActif` préfixent les adresses `/ecoles/…` par `/admin/apercu` |
| Une publication (site et admin, un seul code) | `TexteEnrichi` (texte enrichi affiché), `MediasDuFil` (mosaïque du fil, « +N »), `MediasLus` (mosaïque qui ouvre la visionneuse, document PDF), `ApercuPublication` (la publication entière avec ses domaines et sujets : « Voir » de l'admin) (`Publication.tsx`) ; titre, vues, médias, mots-dièses : `shared/utils/publications.ts` ; texte enrichi : `shared/utils/texteEnrichi.ts` |
| Carte d'un quartier (Google Maps intégré, sans clé) | `CarteLieu` (`CarteLieu.tsx`, propre au front) : profil › Coordonnées et page publique (Contact & localisation) |
| Le vrai logo d'une marque, à ses couleurs : WhatsApp, Facebook, LinkedIn, X, MTN Mobile Money, Orange Money (boutons WhatsApp, choix d'un moyen de paiement, mode de retrait) ; jamais une icône générique à la place | `LogoMarque`, `IconeWhatsApp` (`LogoMarque.tsx`, jetons `reseau-*`, `marque-*`) |
| Un carré en pointillés « Ajouter une photo » (« Photo facultative »), la photo remise au formulaire qui l'enregistre (la photo du profil professionnel, distincte de celle du compte) | `CadrePhoto` (`CadrePhoto.tsx`) ; la photo d'une personne dans l'Emploi : `usePhotoPro` (`data/hooks`) |
| Le CV YIBOLO, tiré du profil professionnel vérifié (candidat et entreprise, un seul code) ; « Aperçu » / « Voir le CV » en pleine page | `CvYibolo`, `BoutonCvYibolo` (`CvYibolo.tsx`) ; les blocs d'une candidature (carte de l'offre, du candidat, étapes, documents transmis, notifications) : `components/candidature/BlocsCandidature.tsx` de `emploi/candidat` |
| « Se déconnecter ? » : la confirmation de toute déconnexion (menu du compte, menu « Mon compte », admin ; demande du 2026-12-28) | `ConfirmerDeconnexion` (`ConfirmerDeconnexion.tsx`) |
| Langue | `ChoixLangue` (`auth` : écrans de connexion ; `compact` : globe seul) |
| Champ de formulaire (`ListeDeroulante` : une `icone` par option possible ; `recherche` : une longue liste avec un champ de recherche et des groupes, ex. les villes ; `motsCles` par option : d'autres mots qui la trouvent, montrés sous elle, ex. les spécialités d'une filière, `useMotsClesFilieres` ; outils communs : `shared/utils/recherche.ts`) | `Champ` (libellé, astérisque, « (facultatif) », aide ou erreur), `ChampTexte` (48 px), `ChampTelephone` (case « +237 » qui ne s'ouvre pas, puis le numéro ; `taille` lg/md), `Indicatif` (la case seule), `ChampMotDePasse` (Afficher / Masquer), `JaugeMotDePasse`, `CaseACocher` (`erreur` : case obligatoire, message dessous), `ListeDeroulante` (`Formulaire.tsx`) ; après un envoi refusé, `allerALErreur` (`shared/utils/erreurs.ts`) |
| Message dans un formulaire · étapes · pièce à joindre | `Encadre` (`info`, `succes`, `attention`, `erreur`) · `BarreEtapes` (au-delà de 4 étapes, une seule ligne « Étape 3 sur 5 : Activité » sur téléphone ; `cercles` : des cercles reliés, faite en vert, en cours en bleu, avec l'état dessous, `etats` : dossier du candidat) · `PieceAJoindre` (`Formulaire.tsx`) ; liste à choix multiples : `ListeMultiple` (`recherche` : un champ de recherche en tête, pour les domaines ; `grand` : 48 px ; `ariaLabel` et `className` pour un filtre de liste, ex. domaines en Modération) ; plusieurs valeurs libres en étiquettes (métiers, spécialités, compétences) : `ListeEtiquettes` |
| Barre d'action d'une fiche sur téléphone (fixée en bas, action principale + boutons d'icône, cachée sur ordinateur ; comme Autopia, demande du 2026-12-04) | `BarreActionMobile` (`BarreActionMobile.tsx`) ; la fiche d'une offre ne s'en sert plus (2026-12-24 : ses boutons sont dans `PiedFormulaire`) |
| Fenêtre d'un formulaire court (560 px, titre, sous-titre, boutons en pied ; `largeur` : `etroite` 400 px, `large` 760 px) | `Fenetre` (`Fenetre.tsx`) : « Donner mon avis », « Postuler », diplôme, expérience, refus d'une candidature ; `pleinEcranMobile` : toute la page sur téléphone, boutons collés en bas (« Postuler ») |
| « Ajouter aux favoris » (maquette page 44, partout où l'on garde un favori) : l'élément, le dossier, Annuler / Ajouter | `FenetreFavori` (`FenetreFavori.tsx`) ; résumé d'un élément : `useApercuFavori` (`shared/hooks/`) ; dossiers : `DOSSIERS_FAVORIS`, `dossierParDefaut` (`shared/utils/favoris.ts`) |
| « Vous n’avez pas encore de site web ? » (école, entreprise) | `ModaleSiteWeb` (`ModaleSiteWeb.tsx`) et `useProposerSiteWeb` (`shared/hooks/`) |
| Statuts de l'Emploi | `BadgeEtatOffre`, `BadgeCandidature`, `BadgeEntreprise`, « ✓ Profil vérifié » `BadgeVerifie` (`BadgesEmploi.tsx`) |
| Une fenêtre qui prend tout l'écran pour lire un contenu comme sur le site (titre centré, croix ronde ; 720 px ou 880 px) : « Voir » de l'admin, l'offre vue par les candidats dans l'espace entreprise | `FenetrePleinePage` (`FenetrePleinePage.tsx`) |
| Plusieurs numéros d'une organisation (école, auto-école, entreprise) : un champ par numéro avec sa croix, « Ajouter un numéro » · la position sur la carte (ma position actuelle, lien Google Maps) | `ListeTelephones` (`ListeTelephones.tsx`) · `PositionCarte` (`PositionCarte.tsx`, `genre` école ou entreprise) |
| Une salle en ligne simulée, sur le modèle des applications de réunion (salle de consultation, session de formation, entretien d'embauche ; un seul code ; demande du 2026-12-16 : « comme Google Meet, en respectant l'app ») : une personne en vidéo (`TuileSalle`, micro coupé en haut à droite), la conversation et ses documents (`fil` : rendez-vous, mission, session ou entretien ; `remplir` dans un panneau), l'**accueil** (l'aperçu de sa vidéo, micro et caméra en boutons ronds, « Entrer dans la salle »), l'**appel en plein écran** sur le bleu nuit de YIBOLO (la personne en grand, sa vignette dans un coin, durée de l'appel, « Vous présentez votre écran » ; en bas l'heure et le titre, les boutons ronds micro, caméra, écran, raccrocher, les panneaux qui s'ouvrent à droite et l'action de fin) | `TuileSalle`, `Conversation`, `AccueilSalle`, `AppelSalle` (`panneaux` : conversation, notes du consultant), `PanneauSalle` (`Salle.tsx`) |
| Les actions de l'entreprise sur une candidature, selon son état (liste, dossier, entretien) | `ActionsCandidature` (`espace-entreprise/components/`) |
| L'état d'une candidature, le même partout (avec son entretien) · l'état d'un entretien · ses détails · l'appel d'un entretien, ouvert dans sa page | `BadgeCandidature etat` (`useEtatCandidature`) · `BadgeEntretien` (`BadgesEmploi.tsx`) · `FaitsEntretien` · `SalleEntretien` |
| Une pièce jointe (nom, taille, « Voir » ; site et admin, un seul code) | `RangeePiece` (`RangeePiece.tsx`) : documents d'une demande de consultation, de la salle, pièces de l'admin |
| Vérification d'un consultant (« En attente de vérification », « Consultant vérifié », « Non validé ») ; statut d'un rendez-vous, d'une demande, d'un paiement de consultation, d'une session de formation | `BadgeConsultant`, `BadgeRendezVous`, `BadgeDemande`, `BadgePaiement`, `BadgeSession` (`BadgesConsultation.tsx`) ; listes et libellés : `shared/utils/consultation.ts`, `common`, clé `consultation` |
| Un champ de fichier, partout (à la place de `<input type="file">`, mêmes propriétés) : quand il accepte des photos, « Ajouter une photo » propose **« Prendre une photo »** (la caméra dans l'application, **sur toute la page** comme l'appareil photo d'un téléphone : un gros bouton rond **posé sur l'image**, au milieu en bas, puis « Reprendre » ou « Utiliser cette photo » ; la caméra de dos sur téléphone, la webcam sur ordinateur) ou **« Choisir une photo »** (« Choisir un fichier » s'il accepte aussi des documents) | `EntreeFichier` (`EntreeFichier.tsx`) ; `BoutonFichier`, `BoutonCamera`, `PieceAJoindre` s'en servent |
| Conseil (encadré bleu pâle, titre facultatif) · pied d'un formulaire | `Conseil` · `PiedFormulaire` (`Formulaire.tsx`) : **collé en bas de l'écran** pendant que le formulaire défile (comme le `FormFooter` d'Autopia, demande du 2026-12-04) ; jamais en carte : une bande blanche légère et un filet seulement quand il flotte (`useColleEnBas`), rien que les boutons à sa place ; boutons à droite sur ordinateur, pleine largeur sur téléphone ; `debut` pour un message à gauche. Tout formulaire met ses boutons dedans |
| Cadre d'un espace de gestion (école, entreprise) · haut et rubriques de son menu | `CadrePro` (`app/layouts/CadrePro.tsx`) · `EnteteMenuPro`, `NavPro` (`MenuPro.tsx`) |
| Cartes et en-tête de l'espace pro et de l'espace entreprise | `CartePro`, `EntetePro` (`racine` : début du fil), `BandeauChiffres`, `MenuPlus`, `ListeLibre`, `SquelettePro`, `BoutonFichier`, `BoutonCamera` (rond, posé sur une image : bannière, logo) (`shared/blocs/BlocsPro.tsx`) ; tableau de bord : `CarteAFaire`, `CarteCompletude`, `ActionsRapides` (`shared/blocs/BlocsTableau.tsx`) |
| Une liste façon boîte de réception (photo, nom, sujet, détails, état, heure ; nouvelle en gras avec un point bleu) : une carte (`Mes clients`, à côté du détail) ou une carte par ligne sur toute la largeur (`cartes`, `large` : « Demandes de prestations ») | `ListeBoite`, `LigneBoite` (`ListeBoite.tsx`) |
| Une liste et le détail de l'élément choisi, côte à côte sur ordinateur ; l'un puis l'autre sur téléphone (images du client : « Demandes de prestations », « Mes clients ») | `ListeDetail` (`ListeDetail.tsx`) |
| Une tuile de chiffre avec une icône (images du client : espace du consultant) · une rangée qui reste sur une ligne dans une colonne étroite | `TuileChiffre icone ton` (`Cartes.tsx`) · `Rangee compacte` (`Rangees.tsx`) |
| Les graphiques des statistiques, **variés** (demande du 2026-12-16 : « n'utilise pas seulement un type de diagramme ») : la courbe (aire) pour l'évolution, l'**anneau** pour les parts d'un tout, les **colonnes** pour peu de catégories, les **barres horizontales** pour les classements | `AnneauRepartition`, `ColonnesRepartition` (`Repartitions.tsx`) ; la même carte en barres, en anneau ou en colonnes : `BarresHorizontales forme` (site), `CarteGraphique forme` (admin) ; courbes : `CourbeVisites` (espace pro, entreprise, consultant), `CourbeStatistiques` (admin) |
| Pages de gestion (espace pro, admin) | `EntetePage`, `CarteSection` et chiffres (`Cartes.tsx`), `Barres`, `ChoixPeriode`, `GraphiqueBarres`, `Pastille` / `Rangee` / `Etape` / `Initiales` (`Rangees.tsx`, tons rouge, bleu, vert, gris, ambre, violet, orange ; `carree`), `TableauDonnees`, filtre en liste déroulante `FiltreDeroulant` |

## Métier partagé de l'univers École (`modules/ecole/etablissements/components/`)
| Besoin | Composant |
|---|---|
| Fil d'Ariane · carte de section · titre de carte | `Ariane` · `Carte` · `TitreCarte` (`Bases.tsx`) ; `RangeePuces` accepte une `icone` par option (pastilles des avis) |
| Favoris · note courte · « Établissement vérifié » · puces à choix unique | `CoeurFavori`, `BoutonFavori` · `NoteCourte` · `MentionVerifie` · `RangeePuces` (`Bases.tsx`) |
| En-tête de fiche (couverture, logo, onglets) · en-tête d'un établissement en bande bleu nuit (maquette ; aussi le haut du profil dans l'espace pro : `sansCadre`, `action`, `actionLogo`, onglets facultatifs) · grille fiche + colonne · partager | `EnteteFiche` · `EnteteBandeau` · `GrilleFiche` · `BoutonPartager` (`fiche/Fiche.tsx`) |
| Galerie | `TuileAlbum` (un album : couverture, icône, nom, nombre), `TuilePhoto`, `TuileVideo` (`fiche/Fiche.tsx`) ; l'onglet Galerie d'une école : `GalerieOnglet` (`fiche/GalerieOnglet.tsx`, albums `useAlbums`, icônes `iconeAlbum`) |
| Listes (IPES, CFP, Autres, auto-écoles, offres d'emploi) | `EnteteListe` (`pilules` : celles d'une autre liste), `RangeePilules`, `RechercheListe`, `FiltreListe`, `FiltreBascule`, `BarreResultats`, `MenuTri`, `PaginationListe` (`liste/`), `VignetteEcole` (son type sur la photo), `GrilleVignettes` (`Vignette.tsx`) ; rangée de cartes en haut (page École, pages d'un type ; `trois` : les types d'offre de l'Emploi, petits onglets sur téléphone ; `court` : le nom sur téléphone) : `CartesLiens` (`liste/CartesLiens.tsx`) ; pages d'un type : `MiseEnPageVue`, `ColonneChoix`, `TitreVue`, `GrilleVue`, `CarteVue`, `LigneFormation` (`liste/Vues.tsx`), `VueFilieres`, `VueDiplomes`, `VueRegions`, `VueVilles`, `VueCours` (`liste/VuesType.tsx`) ; colonne à cocher (diplômes) : `ColonneCases`, une case `CaseFiltre` ; « Affiner la recherche » des auto-écoles : `FiltresAutoEcoles` ; icône et couleur d'une filière ou d'un diplôme : catalogue `ICONES_FORMATIONS`, `COULEURS_ICONES`, `apparenceIcone`, `suggestionFormation`, `suggestionDiplome` (`shared/utils/iconesFormations.ts`), lectures `useIconeFormation`, `useIconeDiplome` (`shared/hooks/useIconeFormation.ts`), choix de l'admin `ChoixApparence` (`modules/admin/referentiels/components/`) ; barre de filtres des listes et de la page École : `BarreFiltres`, un champ `ChampFiltre` (libellé, choix, liste avec recherche et nombres) (`liste/ChampFiltre.tsx`) ; page École : `TypesEcole` (cartes des types vers leurs listes), `RechercheEcole`, `CarrouselEcoles` (la rangée qui défile seule), `VideEcole` (`Ecole.tsx`) |
| Avis (`modules/ecole/avis/components/`) | `ResumeAvis` (`colonne` : l'un sous l'autre), `ArticleAvis`, profils `PROFILS_AVIS` (`avisProfils.ts`), `ActionAvis`, `ReponseAvis`, `AucunAvis`, `Etoiles`, fenêtre `ModaleAvis` (aussi l'avis d'un client sur un consultant, `genre="consultant"`) ; Utile · Signaler : `ActionsAvis` et la fenêtre `FenetreSignalement` (`ActionsAvis.tsx`) |

## Métier de la Consultation (`modules/consultation/consultants/components/`)
| Besoin | Composant |
|---|---|
| Photo ronde d'un consultant · modes d'intervention · type d'un service · pavé d'un service | `PhotoConsultant`, `ModesIntervention`, `TypeService`, `PaveService` (`BlocsConsultant.tsx`) ; textes d'un service (prix selon la tarification, durée) : `useTextesService` |
| Un service (page de la formation) · un service sur une ligne (page publique › Services & Tarifs : icône, type, titre, description, durée, « À partir de » et le prix, action) | `CarteService` · `LigneService` (`CarteService.tsx`) |
| Vignettes de la liste « Consultation » (sans prix) · « Affiner les résultats » de cette liste | `VignetteConsultant`, `VignetteFormation`, `SqueletteConsultants` (`Vignettes.tsx`) · `FiltresConsultation` |
| En-tête de la page publique d'un consultant (bande claire, identité, indicateurs, favori, onglets) | `EnteteConsultant` (`consultants/components/fiche/`) ; les onglets d'une fiche seuls : `OngletsFiche` (`fiche/Fiche.tsx`) |
| Espace du consultant : en-tête, bandeau de vérification, retrait confirmé, vérification d'une expertise ou d'un document | `EnteteEspace`, `BandeauVerification`, `ConfirmerRetrait`, `BadgeVerification` (`espace-consultant/components/BlocsEspace.tsx`) |
| Demander, payer, reporter (et programmer un entretien d'embauche) : créneaux libres **dans un calendrier du mois** (`ChoixCreneau`, devenu un bloc commun `shared/blocs/ChoixCreneau.tsx` ; `heureLibre` : l'heure se tape, pour un entretien), paiement simulé, colonne récapitulative de la demande ; ce que dit une demande (client et consultant) : `FaitsDemande` | `ChoixCreneau`, `ChampsPaiement`, `RecapDemande` |
| Un rendez-vous (client et consultant, un seul code) : ses faits, payer, reporter, annuler | `FaitsRendezVous`, `FenetrePayer`, `FenetreReporter`, `FenetreAnnuler` (`components/mes/BlocsRendezVous.tsx`) ; « Mes consultations » : `ConsultationsClient` |
| La salle de consultation : les notes du consultant (la salle elle-même est commune, voir les blocs) | `NotesSalle` (`components/salle/BlocsSalle.tsx`) |
| La mission (client et consultant, un seul code) : sections, suivi, proposition, étapes, livrables, paiements ; fenêtres du client (accepter, payer une étape, modification, refus, examiner un livrable, confirmer la fin) ; un paiement, son reçu ou sa facture | `SectionMission`, `SuiviMission`, `PropositionMission`, `EtapesMission`, `LivrablesMission`, `PaiementsMission` (`components/mission/BlocsMission.tsx`), `FenetresClient.tsx` ; `FenetrePaiement` (`BlocsRendezVous.tsx`) ; `DocumentPaiement` (`components/mes/`) |
| Devis comparatif : la comparaison des devis, le choix | `ComparaisonDevis` (`components/devis/`) |
| Agenda et demandes du consultant : une ligne de rendez-vous, accepter, refuser | `LigneRdv`, `FenetreAccepter`, `FenetreRefuser` (`espace-consultant/components/BlocsAgenda.tsx`) |
| Une session de formation (page de la formation, « Mes formations », sessions du consultant ; un seul code) : ses faits, une ligne, s'inscrire et payer sa place, la salle d'une session en ligne ; les inscriptions d'un client ; publier une session | `FaitsSession`, `LigneSession`, `FenetreInscription`, `SalleSession`, la vignette de date d'une ligne « Mon compte » `VignetteDate` (`components/formations/BlocsFormation.tsx`), textes des places `usePlacesTexte`, `useInscritsTexte` ; `ListeFormations`, `SalleFormationClient`, `RecuFormation` (`components/mes/FormationsClient.tsx`) ; les inscrits d'une session pour le consultant `InscritsSession` (`espace-consultant/components/`) ; les champs d'une session (du … au …, de … à …, lieu, places, prix ; formulaire de la formation et « Publier une session ») `ChampsSession`, `FenetreSession` (`espace-consultant/components/`) ; ses dates `useDatesSession` ; l'état : `BadgeSession` |

`EnteteFiche` accepte une fiche sans photo de couverture (bande de couleur) et une photo ronde (`rond`, une personne) ; `RangeePuces` prend `ariaLabel` quand elle n'a pas de libellé visible.

Une auto-école ou un permis réutilise ces composants (`EnteteFiche`, `GrilleFiche`, `RangeePuces`…) plutôt que d'en recopier.

## Champs métier partagés (`src/shared/forms/`, propres à ce dépôt)
| Besoin | Composant |
|---|---|
| Lieu (région → département → arrondissement → quartier), canevas | `ChampsLieu` (`ChampsLieu.tsx`) ; l'ancien `SelectionGeographique` ne sert plus qu'aux pages masquées |
| Accords de création et d'ouverture | `ListeAccords`, `ChampsAccord` (`Accords.tsx`) |

## Cadres (`src/app/layouts/`)
| Besoin | Composant |
|---|---|
| Barre du haut (ordinateur, téléphone + onglets des univers) | `Entete` (recherche : `RechercheEntete`, `RechercheEnteteMobile`) |
| Cloche · menu du compte | `ClocheNotifications`, `MenuCompte` (`AccountMenu.tsx`) |
| Pied de page (visiteur seulement : écrans d'inscription) | `PiedDePage` |
| Sans photo ni logo : l'image par défaut (silhouette selon la civilité, école, entreprise) · une personne dans une liste | `ImageParDefaut` (`ImageParDefaut.tsx`) · `Portrait` (`Rangees.tsx`) ; `LogoEcole genre` (`Fiche.tsx`) ; jamais d'initiales |
| Menu de l'espace pro (carte à gauche, tiroir sur téléphone) | `MenuPro` |
| Connexion · inscription et mot de passe oublié | `AuthShell` · `CadreAuth` + `CarteAuth` ; dans `modules/compte/auth/components/` : `TitreAuth`, `ChoixProfil`, `ChoixTypeEtablissement`, `NavigationEtapes`, `VerificationCode`, le mot de passe d’un nouveau compte et sa confirmation `NouveauMotDePasse` ; plusieurs comptes avec le même identifiant : « Quel compte ouvrir ? » dans `Connexion` |
| Aide et contact | `BandeauAide`, `ThemesAide`, `QuestionsAide`, `ContactAide` (`question` : texte déjà écrit), `CartePage` (`modules/pages/components/Aide.tsx`) |
| Une personne et ses espaces : passer d'un espace à l'autre (écran « Ouverture de l’espace… »), garde d'un espace de gestion (« Passer à … ? »), photo d'un espace, résumé et non lues | `BasculeEspaceProvider` (posé par la racine : confirmation « Passer à … ? » et écran d'ouverture, `demanderBascule`), `GardeEspace` (pages d'un espace), `GardePersonnel` (pages de l'espace personnel), la barre d'un espace `EnteteEspace` (`Entete.tsx`) et son `SelecteurEspace`, la liste `ListeMesEspaces` (`MesEspaces.tsx`, une personne invitée), `TuileEspace` ; `useBasculeEspace`, `useResumeEspace`, `useNonLuesDe` ; comment on est arrivé sur la page : `derniereAction`, `chargementSansClic` (`app/layouts/espaces/`) |
| Bulle d'aide (toutes les pages des cadres public et pro) | `BulleAide` (bouton rond en bas à droite, chat de 400 px ou tiroir sur téléphone), `ChatAide` chargé à la demande (`modules/pages/components/assistance/`) |

Anciens composants (`src/shared/ui/`, `src/shared/forms/`) : tous les écrans visibles sont refaits (2026-11-28) ; ce qui reste sert aux pages **masquées** (préinscription, inscription en auto-école, Mon espace, décision du 2026-11-25) ou aux liens (`Lien`, `LienActif`, `Vague` de la landing). On ne s'en sert plus pour un écran neuf ; on les supprime quand plus rien ne les importe.

## Créer un composant
1. Chercher dans ce fichier et sur /design-system.
2. Une variante plutôt qu'une copie. **Dès qu'un élément revient une 2ᵉ fois**, il devient un composant (et la 1ʳᵉ copie est remplacée).
3. Petit, typé, une phrase de documentation, textes traduits, états prévus.
4. Brique ou bloc : l'ajouter au tableau ci-dessus **et** à /design-system. Il sert au site **et** à l'admin : jamais de copie.
5. Un fichier de composant n'exporte que des composants (variantes `cva` dans `shadcn/variants.ts`, hooks dans `hooks/`).
6. Nouveau composant shadcn : `npx shadcn add <nom>` écrit dans un dossier `@/` à la racine : déplacer le fichier dans `src/shared/shadcn/`, remplacer `from "cn"` par `@/shared/utils/cn`, retirer `next-themes` / `dark:` / le paquet `cn` ajouté, l'habiller comme le canevas.
