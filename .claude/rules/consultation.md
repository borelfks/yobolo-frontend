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
| Activité | titre professionnel (« Il s'affiche sous votre nom »), domaines d'expertise (plusieurs, `domainesExpertise`), années d'expérience, **« Disponible pour »** (Consultation en ligne, Consultation en présentiel ; au moins une ; plus de « Séminaires & Conférences »), langues de travail (`languesEmploi`), « À propos de moi » (facultatif, 600 caractères) ; « Recevoir le code » enregistre le compte |
| Justificatifs | pièce d'identité (carte nationale d'identité, passeport ou carte de séjour ; numéro ; fin de validité, refusée si passée ; document), CV, au moins un diplôme / certification avec son document, attestation de travail (facultative, « Expérience confirmée »), NIU et son certificat, déclaration sur l'honneur |

Code : `InfosConsultant` (Infos et Activité, un seul formulaire gardé d'une étape à l'autre), `JustificatifsConsultant`, `SectionInscription`, `creerConsultant` ; listes `PRESTATIONS_CONSULTANT`, `PIECES_IDENTITE`, `EXPERIENCES_CONSULTANT` ; libellés : `common`, clé `consultation`.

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
| Consultation | « Bientôt » tant que son espace n'existe pas |

## Publications (seuls les consultants vérifiés publient ; dans l'application le 2026-12-08)
Faites d'abord dans le canevas (page 3, inspirées de yibolo-client), puis dans l'application (« implémente tout publication »). Code : `modules/communaute/accueil/` (`CartePublier` et `EditeurPublication` dans `Publier.tsx`, `MediasPublication.tsx`, `TexteEnrichi.tsx`, `pages/MesPublications.tsx`, `accueilPublier.ts`) ; lecture et écriture du texte enrichi : `shared/utils/texteEnrichi.ts` (`texteBrut` pour l'admin, les favoris et l'extrait du fil).
- en tête de l'accueil ; consultants **vérifiés** seulement ; un consultant en attente voit pourquoi ; les autres comptes ne la voient pas ;
- **« Créer une publication », pleine page** (demandes du 2026-12-08) : barre du haut (titre centré, croix ronde) ; **sur ordinateur, deux colonnes** (« organise bien le modal ») : à gauche ce qu’on écrit, à droite une colonne qui reste visible, « Domaines et sujets » (**Domaines** 1 à 3 et **Sujets** 5 au plus, en listes à choix multiples `ListeMultiple` ; plus d'écran séparé ni de pastille : « trop de clics ») puis « Ajouter à votre publication » (Photo, Vidéo, Document, avec leur nombre et les formats) ; sur téléphone, la colonne passe sous le texte et Photo, Vidéo, Document restent dans la barre du bas ; à gauche : l'auteur (son titre professionnel dessous), le titre facultatif (150) ; le **texte enrichi visuel** (paragraphe, intertitre, gras, italique, listes, citation, lien ; gardé en Markdown léger, jamais en HTML ; 20 à 5 000 caractères ; mots et minutes de lecture) ; **autant de photos et de vidéos que l'auteur veut, mélangées** (JPG, PNG, WebP de 10 Mo ; MP4, WebM de 50 Mo ; « À la une » sur la première ; « Ajouter des photos », « Ajouter des vidéos ») et **un document PDF** (10 Mo) ; en bas, fixés : « Ajouter à votre publication » (Photo, Vidéo, Document) puis « Enregistrer le brouillon » et « Publier » ;
- la carte de l'accueil, comme celle de Facebook : « Que voulez-vous partager, Alain ? » et Photo · Vidéo · Document (qui ouvrent la fenêtre sur le choix du fichier) ;
- dans le fil et sur sa page : **mosaïque** des photos et des vidéos (4 cases au plus, la dernière dit « +3 » s'il y en a plus ; une vidéo montre ▶), qui ouvre la visionneuse (photos et vidéos à lire) ; document à ouvrir ; sur sa page, le titre et le texte enrichi mis en forme ; « modifiée » ; pour l'auteur, le menu « ⋯ » propose Modifier et Supprimer ;
- un brouillon n'est pas montré à l'admin (rien à modérer) ; une publication masquée l'est avec le motif de l'admin ;
- **« Mes publications »** (`/mes-publications`, menu du compte, colonne de l'accueil) : Toutes · En ligne · Brouillons · Masquées par YIBOLO (avec le motif), recherche ; lectures, j'aime, commentaires ; publier un brouillon, continuer, voir, modifier, supprimer (confirmation).

## En attente (le porteur du projet décidera)
1. **Paramètres** du consultant (mot de passe, photo, téléphone, notifications SMS / e-mail).
2. Son **profil** à ouvrir (« Mon profil », page publique des images du client).
3. Son **espace** (11 menus des images : Tableau de bord, Mon profil, Mes services, Agenda et rendez-vous, Salle de consultation, Demandes de prestations, Mes clients, Revenus et paiements, Avis et réputation, Statistiques, Paramètres) et le parcours d'une mission côté client. Choix à trancher : paiement dans l'application, visio, IA, comparaison, brouillons de services.
