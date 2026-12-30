# YIBOLO — Cahier des charges (front-end et administration)

> Référence fonctionnelle : **ce que fait l'application, écran par écran**, dans son état réel au 2026-12-04 (fausses données, pas encore de serveur).
> La source de vérité visuelle est le **canevas YIBOLO** (planches à 1440 px et 390 px), complété par la maquette Word du client (`C:\Users\USER\Documents\yibolo\NOUVEAU DESIGN YIBOLO.docx`).
>
> Documents liés : [DESIGN.md](DESIGN.md) (apparence), [DECISIONS.md](DECISIONS.md) (historique et points à revoir), [.claude/rules/](../.claude/rules/) (règles pour coder), [README.md](../README.md) (démarrer). L'administration est dans ce dépôt (`/admin`, § 12).

---

## 1. Présentation

**YIBOLO** est la plateforme de **formation, d'expertise et d'emploi en Afrique centrale**. Quatre univers :

| Univers | Pour qui | État |
|---|---|---|
| **École** | trouver un établissement, une formation, une auto-école, un permis | **réalisé** (§ 7 à 9) |
| **Emploi** | offres d'emploi, profil professionnel, candidatures, talents | **réalisé** (§ 10 et 11) |
| **Consultation** | consulter un expert | « Bientôt » dans le menu, page « bientôt disponible » |
| **Métiers** | découvrir les métiers | pas encore dans le canevas |

Plus l'**administration YIBOLO** (`/admin`), pour l'équipe (§ 12).

En attendant l'API de yibolo-backend, toutes les données sont fausses (`src/data/fausses-donnees/`) et gardées dans le navigateur de chaque testeur ; aucun serveur n'est appelé.

**Marché :** Cameroun (10 régions, 58 départements, 360 arrondissements). Interface en **français** (référence) et en **anglais britannique**, montants en **FCFA**, numéros de téléphone camerounais (+237).

---

## 2. Principes

1. **Ce que chacun saisit se voit tout de suite chez les autres** : l'établissement remplit son espace pro → sa fiche publique ; l'entreprise publie une offre → la personne la lit ; la personne remplit son profil professionnel → l'entreprise le voit (une fois validé) ; l'équipe YIBOLO décide → le site change.
2. **Pas de validation par YIBOLO pour les écoles** (décision du 2026-11-27) : compte actif dès l'inscription, formation publiée dès l'enregistrement. **YIBOLO valide** en revanche les **entreprises** et les **profils professionnels**.
3. **Tous les chiffres sont calculés ou mesurés** à partir de la base (notes, avis, formations, établissements, statistiques), jamais recopiés de la maquette. Un bloc vide ne s'affiche pas.
4. **Tout est réel** : aucune action « démo », aucun texte qui parle de démonstration.
5. Tout ce qui appartient à un compte (favoris, candidatures, profil, avis, demandes) porte son identifiant : deux comptes du même navigateur ne partagent rien.

---

## 3. Vocabulaire

| Mot | Sens |
|---|---|
| **École** | l'univers « formation » (menu « École ») ; aussi le profil d'inscription d'un établissement |
| **Établissement** | un IPES, un CFP ou un « Autre » établissement |
| **IPES** · **CFP** · **Autres** | Institut Privé d'Enseignement Supérieur · Centre de Formation Professionnelle · autres établissements (langues, informatique, couture…) |
| **Auto-école** | école de conduite, **une école comme les autres** (même espace, même liste dans l'admin) ; badge **« Agréée »** |
| **Formation** · **Filière** · **Diplôme** | cursus · domaine · titre obtenu (BTS, Licence, Master…) |
| **Permis A, B, C, D, E** | catégories de permis de conduire |
| **Offre d'emploi** · **Candidature** | annonce d'une entreprise · dossier envoyé par une personne |
| **Profil professionnel** · **« ✓ Profil vérifié »** | profil d'emploi d'une personne · validé par YIBOLO |
| **Diplômes / certifications** | ceux d'une personne ou demandés par une offre (Emploi) |
| **Talents** | profils professionnels validés et visibles, que les entreprises consultent |
| **Domaines d'activité** | une seule liste tenue par l'admin (experts, entreprises, offres, profils) ; plusieurs choix possibles |
| **Favoris** | éléments gardés par un compte |
| **Espace professionnel** · **Espace entreprise** | gestion de l'établissement (`/pro/ecole`) · de l'entreprise (`/pro/entreprise`) |
| **Établissement vérifié** | badge vert : accords de création et d'ouverture enregistrés |

Mots anglais : glossaire de [.claude/rules/traduction.md](../.claude/rules/traduction.md).

---

## 4. Comptes et accès

| Rôle | Compte de départ | Première page | Espace |
|---|---|---|---|
| `utilisateur` | Jean Dupont (`jean.dupont@exemple.cm`) | `/accueil` | accueil, École, Emploi, profil professionnel, candidatures, favoris, profil, paramètres, notifications |
| `ipes` | IPC Yaoundé (`contact@ipc.cm`) | `/accueil` | espace pro (`ipc`) |
| `cfp` | CFP du BTP (`contact@cfp-btp.cm`) | `/accueil` | espace pro (`cfp-btp`) |
| `autre` | Centre de Langues Global, centre linguistique (`contact@langues.cm`) | `/accueil` | espace pro (`langues`), adapté aux cours de langue |
| `autre` | Auto-École Conduite Plus (`contact@conduiteplus.cm`) | `/accueil` | espace pro d'une auto-école (`conduite-plus`) |
| `entreprise` | SCD, validée (`contact@scd.cm`) · AgriSud Cameroun, en attente (`contact@agrisud.cm`) | `/accueil` | espace entreprise |
| `consultant` | Alain Tchana, vérifié (`alain.tchana@exemple.cm`) · Hélène Ndjock, en attente (`h.ndjock@exemple.cm`) · Jean Dupont consultant (`jean.dupont.consultant@exemple.cm`) | `/accueil` | espace du consultant |
| `administrateur` | Mireille Atangana, super administratrice (`m.atangana@yibolo.cm`) · Patrick Essomba (`p.essomba@yibolo.cm`) · Carine Fouda (`c.fouda@yibolo.cm`) | `/admin` | administration |

- Mot de passe des comptes de départ : `yibolo2026`. Connexion par e-mail ou téléphone, vérifiée dans la base (mot de passe haché).
- **Un compte, un type** (demande du client du 2026-12-26, comme avant le 2026-12-14) : chacun choisit à l'inscription s'il est une personne, une école, un consultant ou une entreprise, et chaque compte se connecte avec ses propres identifiants. Une école ou une entreprise invite des personnes qui ont un compte YIBOLO (Paramètres › Utilisateurs) : l'espace paraît dans leurs « Mes espaces » (passer dans un espace est grisé pour le moment). Plus de « Créer un espace ». Comptes créés avant par « Créer un espace » : chacun se connecte seul, avec le mot de passe de la personne qui l'avait créé (« Quel compte ouvrir ? » si l'identifiant est le même).
- **Pas de pied de page pour un compte connecté** (2026-12-14) : « Aide et contact » est dans le menu du compte, « Conditions générales · © 2026 YIBOLO » en une ligne au bas de ce menu ; un visiteur garde le pied de page.
- **Pages ouvertes aux visiteurs** : la landing, « Aide et contact », « Conditions générales », la connexion, l'inscription, le mot de passe oublié, la page introuvable. Tout le reste mène à `/connexion?retour=…`, puis à la page demandée. Un visiteur garde l'en-tête et le pied de page de la landing.
- **Les espaces voient tout** (2026-12-28 ; avant, depuis le 2026-12-14, un espace de travail fermé) : une école, une entreprise ou un consultant a la même barre du haut qu'une personne (univers et recherche) et les mêmes pages, sans les actions d'un candidat ; il gère son espace par « Gérer mon espace » (en-tête du menu du compte) ; les pages du compte d'une personne (profil, favoris, candidatures, profil professionnel) le ramènent à son tableau de bord. Un administrateur sur une page du site va à `/admin` ; un autre compte sur `/admin` voit « Accès refusé ». Un compte suspendu ne se connecte plus ; un espace suspendu reste dans les « Mes espaces » des personnes invitées, grisé (« Suspendu par YIBOLO »).
- **Barre du haut** : logo, recherche, univers Accueil · École · Consultation (« Bientôt ») · Emploi (ouvert à la personne, à l'école en lecture et à l'entreprise, qui y trouve son espace), langue, cloche, menu du compte.
- **Menu du compte** : « Mes espaces » (une personne invitée dans une école ou une entreprise) ; puis, personne : « Voir mon profil », Profil professionnel · Mes candidatures · Mes favoris · Paramètres · Aide et contact · Se déconnecter ; école : « Voir ma page publique », Profil de l'établissement · Statistiques · Mes favoris · Paramètres · Aide et contact · Se déconnecter ; entreprise : Mon espace entreprise · Offres d'emploi · Candidatures · Aide et contact · Se déconnecter.

---

## 5. Pages publiques

| Écran | Adresse | Contenu |
|---|---|---|
| **Landing** | `/` | copie gelée de yibolo-client (police et couleurs du canevas depuis le 2026-11-30), réservée aux visiteurs (un compte connecté va à sa première page) |
| **Connexion** | `/connexion` | formulaire à gauche, photo et 4 points de la marque à droite : e-mail ou téléphone, mot de passe (afficher / masquer), « Se souvenir de moi », « Mot de passe oublié ? », « Se connecter », « Créer un compte », « Continuer sans compte » ; erreur « Identifiant ou mot de passe incorrect. » ; double authentification si le compte l'a activée ; code non saisi à l'inscription : « Confirmez votre numéro » |
| **Créer un compte** | `/inscription` | le profil (Personne physique, École, Consultant, Entreprise), puis le parcours de ce profil (§ 5.1) |
| **Mot de passe oublié** | `/mot-de-passe-oublie` | numéro du compte → code à 6 chiffres → nouveau mot de passe → connexion |
| **Aide et contact** | `/aide` | thèmes, questions fréquentes, formulaire de contact (enregistré dans `demandesAssistance`, traité dans l'admin › Assistance ; la réponse arrive dans les notifications de qui a écrit) ; dès qu'un numéro est tapé, la case « +237 » apparaît |
| **Bulle d'aide** | toutes les pages des cadres public, pro et entreprise | chat : la question écrite reçoit une réponse qui se déroule, tirée de l'aide ; 3 questions directes proposées ; sans réponse, « Écrire à l'assistance YIBOLO » mène au formulaire de l'aide, la question écrite ; l'équipe ne répond pas dans le chat |
| **Conditions générales** | `/conditions` | texte des conditions |

### 5.1 Création de compte
- **Profil** : Personne physique · École · Consultant · Entreprise, en cartes.
- **Personne physique** : **Vous** (civilité, prénom, nom, nationalité, lieu) → **Votre accès** (téléphone +237, « numéro WhatsApp », e-mail facultatif, mot de passe de 8 caractères et confirmation, conditions ; « Recevoir le code ») → **Code** (6 cases, renvoi après 60 s ; sans serveur d'envoi, le code est affiché ; « Vérifier »). Le bon code ouvre le compte sur `/accueil`.
- **École** : **Infos** (type d'établissement : IPES, CFP, Centre linguistique, Auto-école, Autre ; nom de l'établissement, sigle, responsable et fonction, téléphone, e-mail, lieu, adresse, mot de passe et confirmation ; « Recevoir le code ») → **Code** → **Documents** (au moins un accord de création et un accord d'ouverture, chacun avec autorité, numéro, dates et document ; NIU et son certificat ; « Créer mon compte ») → l'espace pro de l'école. Une inscription arrêtée avant les documents reprend à cette étape à la connexion.
- **Entreprise** : **Infos** (raison sociale, sigle, un ou plusieurs domaines d'activité, taille, responsable, téléphone, e-mail, siège, mot de passe) → **Code** → **Documents** (RCCM : numéro, date, extrait ; NIU et son certificat ; justificatif d'adresse ; pièce d'identité du représentant légal) → l'espace de l'entreprise, **« En attente »** de validation par YIBOLO.
- Un espace n'a ni mot de passe ni code : on y entre par son compte. Le compte de la personne est enregistré dès l'envoi du code ; un e-mail ou un numéro déjà utilisé par une autre personne est refusé. Lieu : région → département → arrondissement (la ville se déduit) → quartier (texte libre).

---

## 6. Accueil connecté — `/accueil`

- **Trois colonnes** sur ordinateur : le compte et « Mes domaines » · le fil · les experts et les sujets du moment ; sur téléphone, le fil seul.
- **Fil** : publications des experts seulement (pas d'offres, pas d'écoles, pas de formations), avec le nombre de vues, J'aime, Commenter, Partager, menu ⋯ (Enregistrer, Copier le lien, Signaler). Recherche et filtres dans l'adresse : `?vue=enregistres`, `?domaine=`, `?sujet=`, `?q=`. Seuls les consultants vérifiés publient (« Que voulez-vous partager ? », « Créer une publication » en pleine page : domaines et sujets en listes, titre, texte enrichi, photos et vidéos sans limite, un PDF, brouillon) et gèrent « Mes publications » (`/mes-publications`) ; une personne physique ne publie pas ; pas de « Suivre ».
- **Page d'une publication** (`/accueil/publications/:id`) : image en haut, rubrique, titre, auteur, date, actions, texte, sujets, commentaires (un niveau de réponses, modifier, supprimer, signaler).
- Les dates s'affichent en âge (« il y a 3 h », « hier ») jusqu'à une semaine, puis en date.

---

## 7. Univers École

### 7.1 Page École — `/ecoles`
En haut, les **cartes des types** (Toutes les écoles : la page même, en bleu ; IPES, CFP, Centres linguistiques, Auto-écoles, Autres, avec leur nombre calculé), chacune vers la liste de son type ; puis « Que cherchez-vous ? » et, sur une ligne (comme la maquette) : « Rechercher une école » (nom, formation, quartier, permis), **Localisation** (région, ville ou quartier, avec le nombre d'écoles), **Type d’école**, « Rechercher », dans l'adresse (`?q=&lieu=&type=&tri=&page=`) ; plus de recherches fréquentes ; « N établissements trouvés » et « Trier par » (Pertinence, Les mieux notés, Nom). Sans filtre, une **rangée de 4 cartes qui se remplacent** (sans flèches ni défilement : les meilleures écoles de chaque type, en alternance, un multiple de 4 ; chaque carte reste 10 s, s'efface et une autre école apparaît à sa place, chaque place à son tour, jamais ensemble ; 2 places sur tablette, une sur téléphone ; arrêt au survol, au focus, au toucher), puis, sous un trait, **toutes les autres écoles mélangées**, sans séparation par type, 12 par page. Avec un filtre : tous les résultats, sans carrousel. Chaque carte porte son type sur la photo (demande du client, 2026-12-19).

### 7.2 Listes IPES, CFP, Autres — `/ecoles/:type`
En-tête (titre, introduction, pilules des types avec leur nombre), les autres types n'apparaissent plus : à leur place, la **rangée de cartes** IPES (n) · Filières · Diplômes · Régions · Villes · Cours (Jour/Soir) (centre linguistique : Langues, Attestations), chacune une page du type (`/ecoles/:type/filieres|diplomes|regions|villes|cours` : colonne de choix à gauche, cartes ou formations à droite ; pas de « Frais ») ; puis la **barre de filtres de la maquette** (pages 18 à 20, dans le style de l'application ; demande du client du 2026-12-19) : « Rechercher un IPES, une formation… » et « Rechercher », puis **Région, Ville, Filière, Niveau / Diplôme, Cours (Jour/Soir)** (un choix chacun, le nombre d'écoles à côté de chaque option ; deux par ligne sur téléphone ; « Langue » et « Attestation » pour un centre linguistique), « Tout effacer » ; **pas de frais** ; tri (Pertinence, Les mieux notés, Le plus de formations, Nom), vignettes de même taille (sans prix), pagination (« 1 – 10 sur N »). Tout est dans l'adresse.

### 7.3 Fiche d'un établissement — `/ecoles/:type/etablissement/:id/:onglet?`
En-tête : couverture, logo, nom, type et lieu, « Établissement vérifié », note, nombre de formations ; Contacter, Ajouter aux favoris, Partager. Colonne de droite : contact (Appeler, WhatsApp si coché), autres établissements du même type.

| Onglet | Segment | Contenu |
|---|---|---|
| **Aperçu** | — | photo ou vidéo de présentation (Profil › Médias), présentation courte, points forts (sans limite, passent à la ligne), informations clés (sans débordement), principales filières **calculées** avec « Voir plus », dernière actualité (s'ouvre en détail) |
| **Formations** | `formations` | formations publiées, filtres par diplôme et cours |
| **Informations** | `informations` | présentation, informations générales (année de création, statut agréé si accords, diplômes, cours), admission et calendrier **repris des formations**, contact (deux téléphones, e-mail, site web, adresse complète) et **carte Google Maps** (point exact ou quartier), actualités, documents à télécharger, FAQ ; une rubrique vide ne s'affiche pas ; selon les Préférences de visibilité |
| **Avis** | `avis` | résumé des notes, avis triés (Les plus récents, Les mieux notés, Les plus utiles), Utile · Signaler sous chaque avis, réponse de l'établissement, « Donner mon avis » |
| **Galerie** | `galerie` | **albums**, un par titre (choisi dans une liste) : couverture, nom, nombre ; visionneuse plein écran |

**« Voir ma page publique »** (l'école sur sa propre fiche) : aperçu sans aucune action, bandeau « Aperçu de votre page publique », « Retour à mon espace », « Répondre » gardé sous les avis.

### 7.4 Formation — `/ecoles/formations/:id/:onglet?`
En-tête (photo, établissement, nom, diplôme, cours, rentrée), onglets **Détails** · **Programme** (`programme`) · **Conditions d'admission** (`admission`) · **Débouchés** (`debouches` : métiers, secteurs qui recrutent, évolution de carrière) ; à droite : prochaine rentrée et date limite, l'établissement, autres formations (pas dans l'aperçu de sa propre page). Tout vient de « Créer une formation » ; un onglet vide dit « Pas encore renseigné par l'établissement. ». **Aucune mention des frais.**

### 7.5 Auto-écoles — `/ecoles/auto-ecoles`
Même gabarit que les listes : la même barre de filtres (« Raison sociale (nom de l’auto-école) », **Permis, Région, Ville, Quartier**), à gauche « **Affiner la recherche** » (les types de permis à cocher, plusieurs possibles, avec leur icône et leur nombre ; « Réinitialiser les filtres »), tri, vignettes (trois par ligne), pagination.

### 7.6 Fiche d'une auto-école — `/ecoles/auto-ecoles/:id/:onglet?`
En-tête : couverture, logo, nom, lieu, « Agréée » (si un agrément est enregistré), note, année ; Contacter, Ajouter aux favoris, Partager. Colonne de droite : **Contact & accès** (adresse, téléphones, e-mail, site, Appeler, WhatsApp, plan d'accès) et **Pourquoi nous choisir ?** (ses atouts).

| Onglet | Segment | Contenu |
|---|---|---|
| **Aperçu** | — | photo ou vidéo de présentation, présentation, informations clés, permis proposés, galerie en albums |
| **Formations & Permis** | `formations` | une ligne par permis (photo, durée, **son prix**, Voir les détails) |
| **Tarifs** | `tarifs` | une carte par permis avec le prix de **cette** auto-école, ce que comprend le tarif |
| **Planning** | `planning` | prochaines sessions (table `sessions`, dates relatives) |
| **Galerie** | `galerie` | albums aux titres des auto-écoles |
| **Avis** | `avis` | comme un établissement |

### 7.7 Page d'un permis — `/ecoles/auto-ecoles/:id/permis/:code/:onglet?`
« Permis B – Véhicule léger », l'auto-école, durée, âge minimum, prix ; onglets **Aperçu** · **Programme** · **Conditions** · **Tarifs** · **Planning** ; à droite le prix et ce qu'il comprend, Contact & accès. Un permis que l'auto-école ne propose pas ramène à son onglet Formations & Permis.

### 7.8 Avis
« Donner mon avis » ouvre une fenêtre : note globale (1 à 5) et commentaire d'au moins 10 caractères. L'avis s'affiche en tête (« à l'instant ») ; message « Merci ! Votre avis sera publié après vérification par YIBOLO. ». L'établissement connecté répond aux avis de sa fiche.

---

## 8. Compte de la personne physique

- **Mon profil** (`/profil`) : civilité, prénom, nom, nationalité, date de naissance, téléphone (WhatsApp ; un nouveau numéro est confirmé par code), e-mail, résidence, photo (enregistrée dès qu'elle est choisie).
- **Paramètres** (`/parametres/:onglet?`, sur le modèle de ceux de l'école, 2026-12-28) : Compte et accès (son compte, modifié dans Mon profil ; pas de suppression du compte) · Sécurité (celle de l'école : mot de passe de 8 caractères avec une majuscule, un chiffre et un caractère spécial, double authentification, session, activité) · **Notifications** (la liste ; un lien vers leurs réglages) · Préférences (paramètres de notifications par sujet, **SMS** et **E-mail** ; une notification arrive toujours dans l'application ; langue). Ce que voient les entreprises : Profil professionnel › Confidentialité et visibilité.
- **Notifications** (Paramètres › Notifications ; `/notifications` y mène) : Toutes / Non lues, « Nouvelles » puis « Plus tôt » ; un clic la marque lue et ouvre ce dont elle parle ; « Tout marquer comme lu » ; pas de bouton par notification.
- **Mes favoris** (`/favoris`) : filtres Tous · Formations · Établissements · Offres · Publications avec leur nombre ; retirer, tout supprimer ; astuce selon le compte.
- **Profil professionnel**, **Mes candidatures** : § 10.
- Tous ces écrans partagent le cadre « Mon compte » (`CadreMonCompte`) ; boutons de formulaire collés en bas, « Enregistrer » gris tant que rien n'a changé, confirmation avant de quitter sans enregistrer.

---

## 9. Espace professionnel École — `/pro/ecole`

Un seul espace pour les IPES, CFP, Autres et auto-écoles, menu adapté au type. Cadre : barre du haut du site, menu de l'établissement dans une carte de 240 px (photo, nom, type, « Établissement vérifié », « Voir ma page publique ») ; tiroir sur téléphone.

| Menu | Adresse | Contenu |
|---|---|---|
| **Tableau de bord** | `/pro/ecole` | chiffres clés, « À faire », complétude du profil, informations à gérer, actions rapides ; le détail est dans Statistiques |
| **Profil de l'établissement** / **de l'auto-école** | `/pro/ecole/profil/:onglet?` | Informations générales (type, année de création en liste, présentation, points forts) · Coordonnées (`coordonnees` : téléphone et WhatsApp, e-mail, site web, autres numéros (« Ajouter un numéro »), lieu, adresse, puis « Sur la carte » ; sans site : « Vous n’avez pas encore de site web ? ») · Agrément & documents (`agrement` : accords de création et d'ouverture sur la page, NIU) · Médias (`medias` : logo, bannière, photo ou vidéo de présentation, galerie avec titres en liste) |
| **Formations** › Gérer | `/pro/ecole/formations` | tableau (formation, filière, diplôme, durée, rentrée ; Voir, Dupliquer, Supprimer), recherche, filière, tri, pagination |
| **Formations** › Créer | `/pro/ecole/formations/nouvelle/:onglet?` · `…/:id/modifier/:onglet?` | 3 onglets (Informations générales · Présentation · Admission et programme), nom composé depuis la nomenclature ; « Annuler » ou « Enregistrer et continuer » (publiée tout de suite, pas de brouillon) |
| **Contenus et informations** | `/pro/ecole/contenus/:onglet?` | Actualités · Documents (`documents`, liste de contrôle) · FAQ (`faq`) |
| **Permis & tarifs** (auto-école) | `/pro/ecole/permis` | permis proposés, prix de chacun, ce que comprend le tarif |
| **Planning** (auto-école) | `/pro/ecole/planning` | sessions : permis, date, jours, horaires, durée, places |
| **Statistiques** | `/pro/ecole/statistiques` | période, vues, provenance, téléchargements, formations (ou permis) les plus consultées, activités, export PDF ; tout est mesuré |
| **Paramètres** | `/pro/ecole/parametres/:onglet?` | Compte · Sécurité (`securite` : mot de passe, double authentification, sessions, activité) · Notifications (la liste, un lien vers leurs réglages) · Préférences (visibilité des contacts, de l'adresse, des avis ; paramètres de notifications SMS / E-mail ; langue) · Utilisateurs (`utilisateurs`, « Inviter un utilisateur ») · À propos (`a-propos`) |

Une école garde ses favoris (2026-12-28), comme une entreprise et un consultant : dans « Mes favoris » du menu de son espace.

---

## 10. Emploi de la personne et de l'école

| Écran | Adresse | Contenu |
|---|---|---|
| **Offres d'emploi** | `/emploi` | comme l'image du client (2026-12-24) : titre et photo, types d'offre en cartes (Emplois, Stages, Contrats d’apprentissage ; elle s'ouvre sur Emplois), recherche Localisation (Pays · Région · Ville) · Filières · Domaine · Métier et « Rechercher », « Offres en cours » et leur nombre, **une offre par ligne** (logo, entreprise validée, poste, lieu, type d'offre, date limite, compétences, « Voir l’offre » ; pas de salaire sur la ligne) ; à droite « Aide YIBOLO » (profil professionnel, « Publier une offre ») ; pagination ; filtres dans l'adresse |
| **Fiche d'une offre** | `/emploi/offres/:id` | comme l'image du client (2026-12-24) : le poste, l'entreprise, lieu, type, mode, postes, date de publication et domaines en haut ; La mission, Responsabilités, Profil recherché (les points écrits par l'entreprise, puis filières et compétences) ; Conditions de l'offre (lieu, contrat, rémunération, début, date limite, pièces) ; « Postuler à cette offre », « Enregistrer l’offre », « Partager » collés en bas pendant le défilement (`PiedFormulaire`), puis à leur place ; à droite : « Profil et compétences vérifiés », « Aide YIBOLO » (comme la liste), « À propos de l’entreprise » ; sur téléphone, rubriques pliables |
| **Postuler** | fenêtre (pleine page sur téléphone) | seulement avec un profil professionnel vérifié (2026-12-28) : sinon, une fenêtre mène au dossier ; la personne **joint son CV** (jamais repris du profil) et les pièces demandées, un message ; « Une fois envoyée, votre candidature ne peut plus être modifiée. » ; l'entreprise est prévenue |
| **Profil professionnel** | `/profil-professionnel/:onglet?` | encadré court (état et visibilité, « Gérer la visibilité ») ; **Poste recherché** (un ou plusieurs métiers, domaines, spécialités ; contrats, disponibilité, villes, mode, salaire) · **Parcours, diplômes et CV** (`parcours` : niveau, expérience, diplômes / certifications avec document, expériences avec description, compétences, langues, CV) ; envoyé à YIBOLO, validé ou refusé ; seul un nouveau document (justificatif, CV) le renvoie en vérification (2026-12-30) |
| **Mes candidatures** | `/candidatures` | Envoyée, Retenue, Non retenue (motif) ; retirer une candidature en cours |

**Une école** lit la liste et les fiches, partage, garde en favori ; **pas de « Postuler »** ni de « Votre profil et cette offre » (encadré « Seuls les personnes et les consultants peuvent postuler aux offres. ») ; ses vues ne comptent pas.

---

## 11. Espace entreprise — `/pro/entreprise`

Validée par YIBOLO avant de publier (bandeau et bouton désactivé tant qu'elle est « En attente »).

| Menu | Adresse | Contenu |
|---|---|---|
| **Tableau de bord** | `/pro/entreprise` | bannière, chiffres (offres en ligne, candidatures, à examiner, retenus), à faire, complétude, actions rapides |
| **Profil de l'entreprise** | `/pro/entreprise/profil/:onglet?` | Informations générales (domaines, taille, description courte, à propos, logo, bannière ; pas d'avantages) · Coordonnées (`coordonnees` : téléphone et WhatsApp, autres numéros avec « Ajouter un numéro », lieu, adresse ; « Sur la carte » : la position exacte) · Documents (`documents` : registre du commerce, identifiant fiscal, justificatif d'adresse, pièce d'identité du représentant légal ; joindre ou remplacer chacun) |
| **Offres d'emploi** | `/pro/entreprise/offres`, `…/nouvelle` (`?copie=`), `…/:id/modifier` | gérer (publiée, fermée, à sa date limite ; dupliquer, fermer, rouvrir, supprimer) ; publier (champs du § 10, domaines parmi tous ceux de YIBOLO ; type de contrat en liste) ; **apprentissage** : places, coût (payant pour la formation ou par mois, ou gratuit ; pas de rémunération), début, ce qu'on apprend et obtient, âge minimum, matériel, CV facultatif |
| **Candidatures** | `/pro/entreprise/candidatures` (`?offre=`) | Toutes · Nouvelles · Retenues · Refusées, « Profils vérifiés », « Vérifiés d’abord » ; dossier ; Retenir · Refuser (motif) · Annuler la décision ; le candidat est prévenu |
| **Talents** | `/pro/entreprise/talents`, `…/:id/:onglet?` | profils validés et visibles ; recherche, filtres, tri ; fiche Aperçu · Parcours · Avis, CV à télécharger ; « Contacter » seulement pour une entreprise validée |
| **Statistiques** | `/pro/entreprise/statistiques` | vues des offres, candidatures, taux, sources, offres les plus consultées |
| **Paramètres** | `/pro/entreprise/parametres/:onglet?` | ceux de l'espace pro (Compte, Sécurité, Notifications, Préférences : paramètres de notifications et langue, Utilisateurs, À propos) |

---

## 12. Administration — `/admin`

Pour l'équipe YIBOLO (comptes `administrateur`), par la connexion des comptes. Détail : [.claude/rules/administration.md](../.claude/rules/administration.md).

| Rubrique | Contenu |
|---|---|
| **Vue d'ensemble** | chiffres clés (comptes, écoles dont auto-écoles, publications, visites, signalements), nouveaux comptes, comptes par type, établissements par région, **À traiter** |
| **Statistiques** | École, Emploi, Accueil, Comptes |
| **Utilisateurs** | Personnes · Écoles (puce « Auto-écoles ») · Consultants · Entreprises ; Écoles et Entreprises : carte « Sans site web » (nombre, sur combien, demandes « Être contacté ») ; fiche complète de chacun (documents compris), Valider / Refuser (entreprise, profil professionnel), Suspendre, Supprimer |
| **Modération** | Publications, Avis, Commentaires, Contenus des écoles, Offres d'emploi : masquer, rétablir, supprimer |
| **Signalements** | à traiter, traités |
| **Assistance** | demandes d'aide à traiter, traitées, réponse envoyée dans les notifications ; les demandes « Être contacté » (création d'un site web) y arrivent, au nom de l'école ou de l'entreprise |
| **Référentiels** | Domaines d'activité · Sujets · Formations (nomenclature) · Diplômes · Permis · Emploi · Galerie · Découpage géographique |
| **Fonctionnalités à venir** | En préparation · En test · Ouvert |
| **Équipe** | super administrateur seulement : ajouter, nommer, désactiver, retirer |
| **Paramètres** | Mon compte, Sécurité (double authentification), Notifications, Préférences, Plateforme, Journal d'activité |

Ses décisions **agissent sur le site** : contenu masqué → disparaît ; compte suspendu → connexion refusée et fiche retirée ; entreprise ou profil validé → visible ; badge retiré → disparaît.

---

## 13. Pages masquées

Masquées le 2026-11-25 (code gardé, sans adresse ; à refaire d'après le canevas si elles reviennent) : **préinscription** à une formation, **inscription en auto-école** et sa modification, **Mon espace** (Aperçu, Mes préinscriptions, Mes permis, Mes avis) et ses dossiers.

---

## 14. Consultation et Métiers

**Inscription d'un consultant (2026-12-07, complétée le 2026-12-08 ; de nouveau un profil de l'inscription depuis le 2026-12-26)** : un consultant est une personne. Profil « Consultant » → Infos (prénom, nom, civilité, nationalité, « Où êtes-vous situé ? », adresse, téléphone avec WhatsApp, e-mail, mot de passe) → Activité (titre professionnel, domaines d'expertise, années d'expérience, ce qu’il propose (consultations, formations) et son mode d’intervention (en ligne, en présentiel, sur site), au moins un de chaque, langues de travail, « À propos de moi » facultatif ; « Recevoir le code ») → Code → Justificatifs (pièce d'identité : type, numéro, fin de validité, document ; CV ; diplômes / certifications ; attestation de travail facultative ; NIU ; déclaration sur l'honneur). Enregistré « En attente » dans `experts` ; montré sur le site une fois validé par l'admin (Utilisateurs › Consultants › Documents : Valider / Refuser), prévenu par notification. Comptes : `alain.tchana@exemple.cm` (vérifié), `h.ndjock@exemple.cm` (Hélène Ndjock, en attente).

**Le consultant sur le site (2026-12-08)** : accueil (son titre professionnel sous son nom, dans « Experts » une fois vérifié) ; École comme une personne (fiches, avis, favoris) ; **Emploi** : offres, « Mon espace emploi » (candidatures, offres enregistrées), **Postuler sans profil professionnel** (vérifié : « ✓ Consultant vérifié par YIBOLO », et « Profil vérifié » chez l'entreprise, qui suit sa vérification), Mes candidatures (retenue, non retenue avec le motif, notification) ; **Mes favoris** ; **publications** (vérifié) et « Mes publications » ; menu du compte : Mes publications · Mes candidatures · Mes favoris · Notifications · Aide et contact. Admin : sa fiche a aussi l'onglet « Candidatures ». Suspendu : connexion refusée, il disparaît du site avec ses publications.

**En attente** (décision du porteur du projet à venir) : paramètres du consultant, son profil et sa page publique.

« Consultation » : « Bientôt » dans le menu, page « bientôt disponible ». **À venir (maquette : « CONSULTATION ») :** espace du consultant en 11 menus (Tableau de bord, Mon profil, Mes services, Agenda et rendez-vous, Salle de consultation, Demande de prestation, Mes clients, Revenus et paiements, Avis & réputation, Statistiques, Paramètres), puis l'espace public et le parcours d'une mission côté client (maquettes du client, 143 images, `Pictures/yibolo 2`), lot par lot.

---

## 15. Écrans d'erreur et états

- **Adresse inconnue** et **identifiant inconnu** : « Page introuvable », avec un retour.
- **Page qui plante** : « Une erreur est survenue » dans le cadre, menu conservé.
- **Page qui ne se télécharge pas** : « Pas de connexion internet », avec « Réessayer » ; bandeau en bas de l'écran quand la connexion est coupée.
- **Bloc de données en erreur** : « Réessayer » à la place du bloc ; **liste vide** : message et action.
- **Chargement** : squelettes de la même forme que le contenu.
- **Formulaire** : erreur sous le champ ; boutons collés en bas ; « Quitter sans enregistrer ? » avant de perdre une saisie.

---

## 16. Ce qui est simulé

- **Pas de serveur** : tout est enregistré dans la base du navigateur (IndexedDB) ; une fenêtre privée ou un autre navigateur a sa propre copie ; vider les données du site remet les données de départ. Les onglets d'un même navigateur se tiennent à jour entre eux.
- **Code par SMS** : affiché à l'écran.
- Toutes les actions sont réelles : vidéo (lecteur), carte (Google Maps intégré), WhatsApp (wa.me), partage (feuille du téléphone ou lien copié), fichiers joints (enregistrés dans la base, 3 Mo au plus), export PDF (impression).
