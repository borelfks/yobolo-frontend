# L'univers Consultation

Commencé le 2026-12-07, **lot par lot**, à partir des images du client (`Pictures/yibolo 2`, 143 images : espace du consultant, sa page publique, le parcours d'une mission). Chaque lot se fait **d'abord dans le canevas de la Consultation**, puis dans l'application quand le porteur du projet l'a validé (voir [canevas.md](canevas.md)). Décisions datées : [DECISIONS.md](../../docs/DECISIONS.md).

## Le consultant : une personne
- Un consultant est **une personne** (décision du 2026-12-07) : pas de cabinet de conseil, pas de raison sociale ni de registre du commerce.
- Compte de rôle `consultant` (`consultantId`) et fiche dans `experts` (la même table que les experts de l'accueil) ; statut « En attente » / « Validé » / « Refusé » (`statutConsultant`, `consultantVisible`, `shared/utils/consultation.ts`). Les experts de départ sans statut sont validés.
- Comptes de départ : `alain.tchana@exemple.cm` (Alain Tchana, vérifié), `h.ndjock@exemple.cm` (Hélène Ndjock, en attente), mot de passe `yibolo2026`.

## Inscription (5 étapes, 2026-12-08)
Profil « Consultant » → **Infos** → **Activité** → Code → **Justificatifs** (`BarreEtapes` : « Étape 3 sur 5 : Activité » sur téléphone).

| Étape | Ce qu'on saisit |
|---|---|
| Infos | prénom, nom, civilité, nationalité (comme une personne), « Où êtes-vous situé ? » (région → quartier), adresse, téléphone (et WhatsApp), e-mail, mot de passe |
| Activité | titre professionnel (« Il s'affiche sous votre nom »), domaines d'expertise (plusieurs, `domainesExpertise`), années d'expérience, **ce qu’il propose** (Consultations : conseil, audit, accompagnement ; Formations : séminaires, conférences, ateliers ; au moins un), **mode d’intervention** (En ligne, En présentiel dans ses locaux, Sur site chez le client ; au moins un ; demande du 2026-12-10), langues de travail (`languesEmploi`), « À propos de moi » (facultatif, 600 caractères) ; « Recevoir le code » enregistre le compte |
| Justificatifs | pièce d'identité (carte nationale d'identité, passeport ou carte de séjour ; numéro ; fin de validité, refusée si passée ; document), CV, au moins un diplôme / certification avec son document, attestation de travail (facultative, « Expérience confirmée »), NIU et son certificat, déclaration sur l'honneur |

Code : `InfosConsultant` (Infos et Activité, un seul formulaire gardé d'une étape à l'autre), `JustificatifsConsultant`, `SectionInscription`, `creerConsultant` ; listes `PRESTATIONS_CONSULTANT`, `MODES_INTERVENTION`, `PIECES_IDENTITE`, `EXPERIENCES_CONSULTANT` ; libellés : `common`, clé `consultation`.

## Vérification par YIBOLO
- Le consultant arrive « En attente » : dans « À traiter » de la Vue d'ensemble et sur le compteur « Utilisateurs ». Fiche de l'admin : Informations (tout ce qu'il a saisi), **Documents** (Valider, ou Refuser avec un motif), Publications, **Candidatures**, Historique.
- Validé : il est prévenu (notification), il entre dans « Experts » sur l'accueil (son titre sous son nom), ses candidatures portent « Profil vérifié ».
- Suspendu : connexion refusée ; il disparaît de « Experts » avec ses publications (`useExperts`).

## Sur le site (2026-12-08)
| Où | Ce qu'il fait |
|---|---|
| Accueil | lit le fil, J'aime, commente, enregistre ; sa colonne montre son titre professionnel ; **publie** (vérifié) et gère « Mes publications » |
| École | comme une personne : listes, fiches, formations, **avis** (voulu), favoris |
| Emploi | « Emploi » ouvert ; offres, « Mon espace emploi » (sans profil professionnel) ; **Postuler sans profil professionnel** (« ✓ Consultant vérifié par YIBOLO » s'il l'est ; l'entreprise voit « Profil vérifié » et son titre, mention qui suit sa vérification : `useCandidatureVerifiee`) ; Mes candidatures ; `/profil-professionnel` le mène aux offres |
| Favoris | « Mes favoris » comme une personne (`/favoris`) |
| Menu du compte | Mes publications · Mes candidatures · Mes favoris · Notifications · Aide et contact · Se déconnecter |
| Consultation | « Consultation » ouvert : la liste des consultants et des formations, les pages publiques ; **son espace** (`/pro/consultant`, menu du compte « Mon espace consultant ») |

## Publications (seuls les consultants vérifiés publient ; dans l'application le 2026-12-08)
Faites d'abord dans le canevas (page 3, inspirées de yibolo-client), puis dans l'application (« implémente tout publication »). Code : `modules/communaute/accueil/` (`CartePublier` et `EditeurPublication` dans `Publier.tsx`, `MediasPublication.tsx`, `TexteEnrichi.tsx`, `pages/MesPublications.tsx`, `accueilPublier.ts`) ; lecture et écriture du texte enrichi : `shared/utils/texteEnrichi.ts` (`texteBrut` pour l'admin, les favoris et l'extrait du fil).
- en tête de l'accueil ; consultants **vérifiés** seulement ; un consultant en attente voit pourquoi ; les autres comptes ne la voient pas ;
- **« Créer une publication », pleine page** (demandes du 2026-12-08) : barre du haut (titre centré, croix ronde) ; **sur ordinateur, deux colonnes** (« organise bien le modal ») : à gauche ce qu’on écrit, à droite une colonne qui reste visible, « Domaines et sujets » (**Domaines** 1 à 3 et **Sujets** 5 au plus, en listes à choix multiples `ListeMultiple` ; plus d'écran séparé ni de pastille : « trop de clics ») puis « Ajouter à votre publication » (Photo, Vidéo, Document, avec leur nombre et les formats) ; sur téléphone, la colonne passe sous le texte et Photo, Vidéo, Document restent dans la barre du bas ; à gauche : l'auteur (son titre professionnel dessous), le titre facultatif (150) ; le **texte enrichi visuel** (paragraphe, intertitre, gras, italique, listes, citation, lien ; gardé en Markdown léger, jamais en HTML ; 20 à 5 000 caractères ; mots et minutes de lecture) ; **autant de photos et de vidéos que l'auteur veut, mélangées** (JPG, PNG, WebP de 10 Mo ; MP4, WebM de 50 Mo ; « À la une » sur la première ; « Ajouter des photos », « Ajouter des vidéos ») et **un document PDF** (10 Mo) ; en bas, fixés : « Ajouter à votre publication » (Photo, Vidéo, Document) puis « Enregistrer le brouillon » et « Publier » ;
- la carte de l'accueil, comme celle de Facebook : « Que voulez-vous partager, Alain ? » et Photo · Vidéo · Document (qui ouvrent la fenêtre sur le choix du fichier) ;
- dans le fil et sur sa page : **mosaïque** des photos et des vidéos (4 cases au plus, la dernière dit « +3 » s'il y en a plus ; une vidéo montre ▶), qui ouvre la visionneuse (photos et vidéos à lire) ; document à ouvrir ; sur sa page, le titre et le texte enrichi mis en forme ; « modifiée » ; pour l'auteur, le menu « ⋯ » propose Modifier et Supprimer ;
- un brouillon n'est pas montré à l'admin (rien à modérer) ; une publication masquée l'est avec le motif de l'admin ;
- **« Mes publications »** (`/mes-publications`, menu du compte, colonne de l'accueil) : Toutes · En ligne · Brouillons · Masquées par YIBOLO (avec le motif), recherche ; lectures, j'aime, commentaires ; publier un brouillon, continuer, voir, modifier, supprimer (confirmation).

## Dans l'application : lots 1 et 2 (2026-12-10, « vas 1 et 2 implémente dans l'app »)
- **« Consultation » ouvert à tous les comptes** (`/consultation`, `Consultants`) : vues Consultants et Formations (pilules), recherche, filtres Type de service (Type de formation dans la vue Formations), Domaine, Mode d’intervention, Ville, Langue, Prix ; tri, pagination, tout dans l'adresse. **Pas de prix sur les vignettes** ; pas de disponibilité affichée (elle viendra avec les réservations) ; pas de bouton « Demander » ni « Réserver » avant le lot 3.
- **Page publique** (`/consultation/consultants/:id/:onglet?`, `FicheConsultant`) : le gabarit de la fiche d'un établissement (bande de couleur sans photo de couverture, photo ronde), onglets Profil (à propos, domaines, **expertises vérifiées**), Services & Tarifs, Expérience, Réalisations, Avis clients (note calculée), Publications ; « En bref » et le prix de départ à droite ; « Partager ». Le consultant la voit en **aperçu**, même en attente de vérification ; un client ne voit que les consultants vérifiés. Ses vues sont **mesurées** (`vueConsultant`), sauf les siennes. Les noms de la colonne « Experts » de l'accueil y mènent.
- **Espace du consultant** (`/pro/consultant`, `ConsultantLayout`, menu `consultantNav`) : Tableau de bord (vues de sa page sur 30 jours, services en ligne, expertises vérifiées, note ; « À faire » ; complétude ; actions rapides) · **Mon profil** (Informations : photo, titre, expérience, domaines, ce qu'il propose, modes, langues, à propos ; Expertises : « Ajouter une expertise » en 4 étapes, envoyée « En attente » ; Expériences ; Réalisations ; Documents : ceux de l'inscription et « Ajouter un document », vérifié par YIBOLO) · **Mes services** (consultations : type de prestation, tarification à l'heure / au forfait / sur devis, forfait de séances, livrables ; formations : format, prix pour le groupe, participants, attestation ; packs : ce qu'il comprend, durée en mois ; publiés tout de suite, en ligne ou désactivés, modifier, supprimer) · **Mes disponibilités** (jours, heures, pause, créneau, délai, annulation gratuite, jours fermés). Bandeau tant que son profil n'est pas vérifié.
- **Admin** : fiche du consultant › **Expertises** (Valider, Refuser avec motif) et **Services** (Masquer, Rétablir : `moderations`, comme la Modération) ; Documents › « Documents ajoutés depuis l’inscription » (Valider, Refuser) ; « À traiter » : expertises et documents à vérifier. Le consultant est prévenu (sujet de notification **« Consultations »**, `consultation`).
- Tables : `servicesConsultant`, `expertisesConsultant`, `experiencesConsultant`, `realisationsConsultant`, `avisConsultants`, `disponibilitesConsultant`, `documentsConsultant` ; lectures `useConsultants`, `useConsultantPublic`, `useServicesEnLigne` ; code `modules/consultation/consultants/` (namespace `consultation`) et `modules/consultation/espace-consultant/` (namespace `consultant`).
- Les experts de départ sont des **personnes** (Paul Mbarga, Serge Nkoulou, Estelle Mballa…), avec leur titre, leurs langues et leurs modes.

## Dans le canevas, pas encore dans l'application (pages 6 à 9, lots 3 à 7 ; à valider)
Le reste de l'univers est dessiné dans le canevas de la Consultation (« vas-y implémente » attendu, partie par partie).

| Page du canevas | Ce qu'elle montre |
|---|---|
| 4. Trouver un consultant | « Consultation » ouvert à tous les comptes : Consultants et Formations (pilules en haut) ; filtres **Type de service** (consultations, formations, packs ; « Type de formation » dans l'onglet Formations : formation, séminaire, conférence, atelier ; voulu même si les pilules existent, 2026-12-10), Domaine, Mode d'intervention, Ville, Langue, Prix, « Disponible cette semaine » ; page publique (Profil, Services & Tarifs, Expérience, Réalisations, Avis, Publications) ; « Comparer » (3 au plus) ; **devis comparatif** (la même demande à 3 consultants, chacun répond par un devis, le client en choisit un) |
| 5. L'espace du consultant (`/pro/consultant`) | 11 rubriques et « Mes consultations » ; tableau de bord ; Mon profil (Informations, Expertises vérifiées par YIBOLO en 4 étapes, Expériences, Documents, avec « Ajouter ») ; Mes services (consultations ; formations : séminaire, conférence, atelier ; **packs**), disponibilités, paramètres |
| 6. Demander, réserver, payer | réserver un service, une formation ou un pack (créneau libre, mode d'intervention, paiement) ; demander une consultation en 4 étapes (Besoin, Modalités, Documents, Confirmation) ; « Demandes de prestations » du consultant (accepter un créneau, en proposer un autre, proposer une mission, refuser) ; « Mes consultations » d'une personne, d'une entreprise, d'une école, d'un consultant |
| 7. Rendez-vous et salle | rendez-vous du client (rejoindre, reporter, annuler) ; agenda du consultant ; salle de consultation |
| 8. La mission | proposition en 4 étapes (contenu, étapes payées une à une, pièces jointes, envoi) ; le client accepte, demande une modification ou refuse ; livrables (valider, demander des ajustements) ; rendez-vous planifié dans la mission ; **fin de mission** : le consultant la marque terminée, le client confirme puis évalue la prestation |
| 9. Clients, revenus, réputation, admin | clients et leur dossier, revenus et retrait, factures, avis (et « Répondre »), statistiques ; notifications « Consultations » (consultant et client) ; admin : Consultations (demandes, rendez-vous, missions, paiements, avis), fiche du consultant › Services, Statistiques › Consultation |

Décisions prises dans le canevas (notes des pages) :
- les **clients** : personne, entreprise, école ou consultant ; chacun a « Mes consultations » dans son compte ou son espace ;
- les **formations** (séminaire, conférence, atelier ; prix pour le groupe) restent dans les services, à côté des consultations et des packs ; un service est **publié tout de suite** (pas de brouillon) ;
- **paiement simulé** (MTN Mobile Money, Orange Money, carte) : YIBOLO prélève **10 %** ; annulation gratuite jusqu'à 24 h avant (remboursé) ; une mission se paie **étape par étape** ;
- la **salle de consultation** est simulée en attendant LiveKit ;
- la **proposition acceptée tient lieu de convention** : pas de cadrage, de convention ni de signature ;
- **comparer** 3 consultants au plus (depuis sa page publique ou « Mes favoris » ; tableau côte à côte, critères à cocher, « Choisir ce consultant ») ; **devis comparatif** : la même demande à 3 consultants, chacun répond par son devis (montant, délai, livrables, modes, message), le client en choisit un (il tient lieu de convention, acompte payé), les autres sont prévenus « Devis non retenu » ;
- **pas de prix sur les vignettes** des listes de consultants et de formations (comme sur l'image du client) ; **« Mes favoris » garde le prix** (« À partir de … », « … pour le groupe »), comme sur son image (décision du 2026-12-10) ; le prix est sur la page publique et dans la comparaison ;
- l'**avis** d'un client : note globale et commentaire (sans notes par critère), publié après vérification par YIBOLO ;
- **pas d'assistant IA** ;
- l'étape « Activité » de l'inscription dit ce qu'il propose (consultations, formations) et son **mode d'intervention** (en ligne, en présentiel, sur site) : **dans l'application depuis le 2026-12-10** (page 1 du canevas, inscription et connexion, implémentée).
