# Comptes et accès

## Une personne, plusieurs espaces (décision du 2026-12-14)
- **Tout le monde crée un compte de personne** (`/inscription` : Vous → Votre accès → Code) ; plus de choix « École, Consultant, Entreprise, Personne » au départ.
- **Comme yibolo-client** (« ça doit se comporter comme yibolo-client », 2026-12-14) : son fonctionnement d'avant « un compte, un espace » (commit 1bfe5f2), adapté au menu du compte.
- Depuis le menu du compte, **« Créer un espace »** ouvre une fenêtre de choix (`FenetreCreerEspace`), puis le formulaire (`/creer-un-espace/:type?`) : **Devenir consultant**, **Créer une école**, **Créer une entreprise**. La personne envoie ce qui est propre à l'espace (Infos, Activité, Documents ou Justificatifs ; **ni mot de passe ni code** : elle est déjà inscrite), l'espace est créé et elle y entre aussitôt. **Un espace de chaque type** par personne (un espace suspendu compte) : la fenêtre ne propose que les types manquants, et « Créer un espace » disparaît quand elle a les trois (`genresLibres`).
- **« Mes espaces »** dans le menu du compte : la personne (« Espace personnel ») et ses espaces, coche sur l'espace actif, pastille des notifications non lues des autres, un espace suspendu grisé avec « Suspendu par YIBOLO » ; une **pastille rouge** sur le bouton du menu quand un autre espace a des notifications non lues. Un clic sur un espace demande **confirmation** (« Passer à … ? », les deux espaces côte à côte, Annuler · Changer d’espace), puis l'écran « Ouverture de l’espace… » (1,1 s) et son tableau de bord ; la page quittée est remplacée dans l'historique. L'espace actif est gardé sur la personne (`espaceActif`) et retrouvé à la connexion.
- Chaque espace reste **un compte** de la table `comptes` (rôle `ipes`, `cfp`, `autre`, `entreprise`, `consultant`, avec `ecoleId`, `entrepriseId`, `consultantId`) et porte **`proprietaireId`** (la personne) ; il n'a **pas de mot de passe** : on n'entre que par la personne. Tout ce qu'un espace possède (favoris, candidatures, notifications, demandes, avis…) porte l'identifiant du compte de l'espace : **on agit au nom de l'espace actif**.
- Une page d'un autre espace (`GardeEspace`) : après un **clic** (lien, notification) ou une **adresse tapée**, la même fenêtre « Passer à … ? » ; « Annuler » revient à la page d'avant (adresse tapée : à l'accueil de l'espace actif). Après un **retour arrière, un rechargement ou une redirection** (l'arrivée après la connexion), on revient sans question à l'accueil de l'espace actif.
- **Invités** : une école ou une entreprise invite une personne **inscrite sur YIBOLO** (Paramètres › Utilisateurs, retrouvée par son numéro ou son e-mail ; sinon « Aucun compte YIBOLO avec ce numéro ») ; elle est prévenue et l'espace paraît dans ses « Mes espaces » (« En attente » jusqu'à sa première entrée ; « Inactif » : plus d'accès). En tête des utilisateurs : la personne qui a créé l'espace (Administrateur).
- La **sécurité** (mot de passe, activité) est celle de la personne, même depuis les Paramètres d'un espace ; la double authentification d'une école est demandée à la connexion si l'école est l'espace actif.
- **Un espace de travail fermé** (décision du 2026-12-14, « en basculant sur l'espace pro, je vois encore tous les autres onglets ») : dans une école, une entreprise ou un espace consultant, la barre du haut n'a plus d'univers ni de recherche : le logo (vers le tableau de bord), le **nom de l'espace** qui ouvre « Mes espaces » (`SelecteurEspace`, pastille des non lues ailleurs), la langue, la cloche et le compte (`EnteteEspace`). Le menu de gauche fait tout le travail de l'espace. Les pages de l'espace personnel (fil, École, Consultation, Emploi, favoris, profil, candidatures…) proposent d'y revenir (`GardePersonnel` : la même fenêtre « Passer à … ? » après un clic, le tableau de bord de l'espace après un retour arrière), sauf :
  - **école** : l'aperçu de sa page publique (fiche, formations, permis) ; la Consultation (« Trouver un consultant » depuis sa rubrique Consultations : liste, page d'un consultant, Demander, Comparer, devis, salle) ;
  - **entreprise** : la Consultation, comme une école ;
  - **consultant** : son aperçu (sa page), la salle, « Mes publications » et la lecture d'une publication ;
  - tous : Aide et contact, Conditions générales, Notifications (la page mène une école et une entreprise aux leurs), « Créer un espace ».
- **L'espace personnel fait tout le reste** : le fil de l'accueil (avec, en tête, « Que voulez-vous partager ? » pour qui a un espace consultant : on y publie au nom du consultant ; **« Mes publications »** est une page de son compte, comme avant : menu du compte, « Mon compte », colonne de l'accueil ; décisions du 2026-12-15), École, Consultation (comme client), Emploi (postuler, Mes candidatures), Mes favoris, les avis. Un espace ne garde **pas de favoris** (`FavorisDuCompte`).
- Après la connexion : le tableau de bord de l'espace où la personne était (`espaceActif`), sinon l'accueil ; la première page d'un espace (`account.home`) est son tableau de bord.
- Code : `modules/compte/auth/espaces.ts` (`espacesDe`, `estEspace`, `genreEspace`, `accueilEspace`), `useSession` (`personne`, `espaces`, `changerEspace`), `app/layouts/espaces/` (`BasculeEspaceProvider`, `GardeEspace`, `TuileEspace`, `useResumeEspace`), page `CreerEspace`.

## Comptes (table `comptes` de la base)
Les comptes de démo ouvrent **la personne** qui possède l'espace, dans cet espace (son `espaceActif`).

| Rôle | Nom | Établissement | Première page |
|---|---|---|---|
| `utilisateur` | Jean Dupont (personne physique) avec **les trois espaces**, remplis : son espace consultant « Jean Dupont » (`compte-jean-consultant`, `expert-jean-dupont` : services, expertises, disponibilités, demandes, rendez-vous, missions, paiements, avis, copiés de ceux d'Alain Tchana), l'**IPC** et **SCD** qu'il a créés (Thierry Mbida et Paul Ndzana y sont invités comme administrateurs) ; il n'a plus de « Créer un espace » | — | `/accueil` |
| `utilisateur` | les personnes derrière les espaces de démo : Thierry Mbida (IPC), Joseph Owona (CFP du BTP), Grace Fon (Centre Linguistique), Martin Abessolo (Conduite Plus), Paul Ndzana (SCD), Mireille Ewane (AgriSud), Alain Tchana, Hélène Ndjock ; elles se connectent avec les identifiants de démo de leur espace | `personne-…` | `/accueil` |
| `ipes` | IPC Yaoundé | `ipc` | `/accueil` |
| `cfp` | CFP du BTP | `cfp-btp` | `/accueil` |
| `autre` | Centre de Langues Global (centre linguistique) | `langues` | `/accueil` |
| `autre` | Conduite Plus (auto-école) | `conduite-plus` | `/accueil` |
| `entreprise` | SCD (Société Camerounaise de Distribution, validée), AgriSud Cameroun (en attente) | `entrepriseId` : `scd`, `agrisud` | `/accueil` |
| `consultant` | Alain Tchana (vérifié), Hélène Ndjock (en attente) | `consultantId` : `expert-tchana`, `expert-ndjock` | `/accueil` |
| `administrateur` | Mireille Atangana (super administratrice), Patrick Essomba, Carine Fouda (équipe YIBOLO) | — | `/admin` |

- **Première page** : l'accueil connecté pour une personne, le tableau de bord pour un espace, `/admin` pour l'équipe YIBOLO. « Mes favoris » : la personne seulement (décision du 2026-12-14 ; avant : l'école gardait des offres et lisait l'Emploi).
- **Favoris, candidatures, profil professionnel, avis, demandes** : tout ce qui appartient à un compte porte son `compteId` ; deux comptes du même navigateur ne partagent rien.
- **Une personne, plusieurs espaces** (ci-dessus) : on change d'espace par « Mes espaces », sans se déconnecter.
- Session : `useSession()` (`modules/compte/auth/hooks/useSession.tsx`) garde l'identifiant du compte sous `yibolo:compte` ; le compte est lu dans la base. À la première visite : **visiteur non connecté**.
- L'établissement de l'espace pro : `useMonEcole()` (celui du compte ; l'IPC par défaut).

## Connexion (`/connexion`)
1. Identifiant (e-mail ou téléphone) + mot de passe, validés par zod ; n'importe quelles valeurs valides sont acceptées.
2. L'identifiant (e-mail ou téléphone) et le mot de passe sont **vérifiés dans la base** (mot de passe haché, `shared/utils/motDePasse.ts`). Comptes de départ : `jean.dupont@exemple.cm` (Personne physique), `contact@ipc.cm` (École – IPES), `contact@cfp-btp.cm` (École – CFP), `contact@langues.cm` (École – Autre), `contact@conduiteplus.cm` (Auto-école), tous avec le mot de passe `yibolo2026`. Erreur : « Identifiant ou mot de passe incorrect. ».
3. Après connexion : message « Bienvenue, … ! » et arrivée sur la première page du compte.
4. « Mot de passe oublié ? » : page `/mot-de-passe-oublie` (comme yibolo-client) : numéro du compte → code à 6 chiffres (affiché à l'écran, faute de SMS sans serveur) → nouveau mot de passe enregistré (haché). « Se souvenir de moi » coché : la session reste après fermeture du navigateur ; sinon elle s'arrête (stockage de la visite). « Continuer sans compte » mène à l'accueil.

## Inscription (`/inscription`) et « Créer un espace » (`/creer-un-espace`)
1. **Inscription** : la personne seulement (Vous → Votre accès → Code). Le compte est enregistré dès l'envoi du code ; un numéro ou un e-mail déjà utilisé par une autre personne est refusé.
2. **Créer un espace** : Espace (Devenir consultant · Créer une école · Créer une entreprise) → **Infos** (école : type, nom, sigle, responsable prérempli avec le nom de la personne, fonction, téléphone, e-mail, lieu, adresse ; entreprise : en plus les domaines et la taille) → **Documents** ; consultant : Infos (reprises de son compte) → Activité → Justificatifs.
3. **Documents** (obligatoires) : école : au moins un accord de création et un accord d'ouverture, chacun avec son autorité, son numéro, ses dates et son document (`ListeAccords`, table `accordsEtablissement`), puis le NIU et son certificat.
4. **« Créer mon espace »** : l'espace (statut « Validé ») et son établissement sont enregistrés, et la personne **entre directement dans son espace**. **Pas de validation par YIBOLO** pour une école (décision du 2026-11-27) ; une entreprise et un consultant attendent la validation, comme avant.

## Accès
| Situation | Résultat |
|---|---|
| Une page d'un espace (`/pro/ecole…`, `/pro/entreprise…`, `/pro/consultant…`) quand la personne a un espace de ce genre qui n'est pas l'espace actif | après un clic ou une adresse tapée : fenêtre « Passer à … ? » (Changer d’espace ou Annuler) ; après un retour arrière, un rechargement ou une redirection : accueil de l'espace actif |
| La même page sans espace de ce genre | → première page du compte (visiteur : `/connexion?retour=…`) |
| Visiteur sur la landing, « Aide et contact », « Conditions générales », la connexion, l'inscription, le mot de passe oublié, une adresse inconnue | ouvertes, avec la navigation de la landing (en-tête et pied de page) |
| Visiteur sur toute autre page (annuaires, fiches, formations, auto-écoles, accueil connecté, favoris, Consultation, Emploi…), y compris depuis une carte ou la recherche de la landing | → `/connexion?retour=<page>`, puis la page demandée une fois connecté (`GardeConnexion`, décision du 2026-11-30) |
| Compte qui n'est pas de l'équipe YIBOLO sur `/admin` | « Accès refusé » |
| Administrateur sur une page du site | → `/admin` |
| Personne suspendue par l'équipe YIBOLO | connexion refusée : « Ce compte est suspendu par YIBOLO… » |
| Espace (école, entreprise, consultant) suspendu | il **reste dans « Mes espaces »**, grisé, « Suspendu par YIBOLO » ; un clic n'y entre pas et affiche « … est suspendu par YIBOLO : vous ne pouvez plus y entrer. Écrivez-nous depuis « Aide et contact ». » ; ses pages ramènent à l'accueil ; la personne garde son espace personnel (décision du 2026-12-14) |
| « Se déconnecter » | → `/connexion` |

- Menu du compte (canevas « Menu du compte ouvert ») : en tête, le nom et « Voir mon profil » (personne) ou « Voir ma page publique » (école).
  - Personne : Profil professionnel · Mes consultations · Mes candidatures · Mes favoris · Paramètres · Aide et contact · Se déconnecter.
  - École : Profil de l'établissement · Statistiques · Consultations (`/pro/ecole/consultations`) · Paramètres (de l'espace pro) · Aide et contact · Se déconnecter.
  - Entreprise : Mon espace entreprise · Offres d'emploi · Candidatures · Consultations (`/pro/entreprise/consultations`) · Aide et contact · Se déconnecter.
  - Consultant : voir ci-dessous ; être client d'un autre consultant se fait dans l'espace personnel (« Mes consultations »).
  - On donne un avis depuis l'onglet Avis d'une fiche (« Donner mon avis »).
- « Voir ma page publique » ouvre un **aperçu** de la fiche de l'école : sans actions, seulement la navigation et « Répondre » aux avis (voir [avis-et-favoris.md](avis-et-favoris.md)).
- Il n'y a pas de vraie sécurité (pas encore d'API) : ces gardes servent la démonstration. Ne pas ajouter de logique d'authentification réelle.

## Consultant (univers Consultation, décision du 2026-12-07)
- Un consultant est **une personne** (décision du 2026-12-07, dans l'application le 2026-12-08) : pas de cabinet, pas de RCCM.
- **« Devenir consultant »** depuis son compte (décision du 2026-12-14 ; avant : inscription en 5 étapes) : **Infos** (prénom, nom, civilité, nationalité, « Où êtes-vous situé ? », adresse, téléphone et WhatsApp, e-mail ; repris de son compte, sans mot de passe) → **Activité** (titre professionnel, **un ou plusieurs domaines d'expertise** (`domainesExpertise`), années d'expérience, **ce qu’il propose** (consultations, formations ; au moins un), **mode d’intervention** (en ligne, en présentiel, sur site ; au moins un), langues de travail (`languesEmploi`), « À propos de moi » facultatif ; « Continuer ») → **Justificatifs** (pièce d'identité : type, numéro, fin de validité et document ; CV ; au moins un diplôme / certification avec son document ; attestation de travail facultative ; NIU et son certificat ; case « Je certifie l'exactitude… »). `InfosConsultant` (étapes Infos et Activité, un seul formulaire), `JustificatifsConsultant`, `creerConsultant` ; listes : `PRESTATIONS_CONSULTANT`, `PIECES_IDENTITE` (`shared/utils/consultation.ts`).
- Tout ce qu'il saisit se voit dans sa fiche de l'admin (Informations, Documents) ; une fois validé, son titre professionnel est la ligne sous son nom sur l'accueil (colonne « Experts », auteur d'une publication).
- Le consultant est enregistré dans `experts` (la même table que les experts de l'accueil) **« En attente »** ; le compte (`role: 'consultant'`, `consultantId`) arrive sur l'accueil connecté. Il n'est **montré sur le site** (`useExperts`) qu'une fois **validé par l'admin** (Utilisateurs › Consultants › fiche › Documents : Valider, ou Refuser avec un motif ; « À traiter » et compteur rouge) ; il en est prévenu (notification). Les experts de départ sans statut sont validés.
- **Emploi** : depuis le 2026-12-14, la personne postule **depuis son espace personnel** (avec son profil professionnel, comme toute personne) ; l'espace consultant n'a plus d'Emploi. Avant (décision du 2026-12-08) : il lisait les offres et **postulait sans profil professionnel** (pas de fenêtre « Compléter mon profil » ; vérifié par YIBOLO, sa candidature porte « Profil vérifié », qui suit sa vérification : validé après avoir postulé, il le porte aussi, et son titre professionnel) ; il suit **Mes candidatures** ; « Mon espace emploi » à droite des offres (sans profil professionnel) ; le profil professionnel ne le concerne pas. Il lit aussi les écoles, comme une personne.
- **Son espace** (`/pro/consultant`, depuis le 2026-12-10 ; organisé comme sur les images le 2026-12-13) : Tableau de bord · Mon profil · Mes services · Agenda & Rendez-vous · Salle de consultation · Demandes de prestations · Mes clients · Revenus & Paiements · Avis & Réputation · Statistiques · Paramètres (voir [consultation.md](consultation.md)). Menu du compte : « Voir ma page publique » (son aperçu) · **Mon espace consultant** · Mes publications · Notifications · Aide et contact · Se déconnecter (son titre professionnel sous son nom) ; ses pages de compte (`CadreMonCompte`) : Mes publications · Mes candidatures · Mes favoris · Notifications ; **publications** réservées aux consultants vérifiés (voir [consultation.md](consultation.md)) ; **Mes favoris** comme une personne (`/favoris` : formations, établissements, offres, publications) ; ses notifications sur `/notifications`. Il donne un avis sur une école comme une personne (voulu, 2026-12-08).
- Un consultant **suspendu** par l'admin n'entre plus dans son espace consultant (grisé dans « Mes espaces » ; la personne se connecte encore, dans son espace personnel) et disparaît de la colonne « Experts » avec ses publications (`useExperts`).
- `/profil-professionnel` le mène aux offres ; `/profil`, `/parametres`, `/pro/ecole…`, `/pro/entreprise…` et `/admin` ne sont pas pour lui ; `/pro/consultant` n'est que pour lui.
- **Ses Paramètres** (`/pro/consultant/parametres`, 2026-12-10) : Compte, Sécurité, Notifications (SMS / e-mail), Encaissement, Préférences (voir [consultation.md](consultation.md)) ; sa photo se change dans Mon profil.

## Entreprise (univers Emploi, décision du 2026-12-02)
- « Créer une entreprise » depuis son compte (décision du 2026-12-14) : Infos (raison sociale, sigle, un ou plusieurs domaines d'activité (`domaines`), taille, responsable, téléphone, e-mail, siège) → Documents (RCCM : numéro, date, extrait ; NIU et son certificat). L'entreprise est enregistrée **« En attente »** (table `entreprises`) et entre dans son espace (`/pro/entreprise`).
- **Validée par l'admin** (Utilisateurs › Entreprises › fiche de l'entreprise : Valider, ou Refuser avec un motif ; les entreprises à valider sont signalées dans le menu et dans « À traiter » de la Vue d'ensemble) ; l'entreprise en est prévenue (cloche). Tant qu'elle n'est pas validée, elle complète son profil mais **ne publie pas d'offre** (bandeau, bouton désactivé).
- Espace : Tableau de bord · Profil de l'entreprise (Informations générales, Coordonnées, Documents en lecture ; sans site web : « Vous n’avez pas encore de site web ? », comme une école) · Offres d'emploi (Gérer, Publier : publiée tout de suite, fermée par l'entreprise ou à sa date limite, dupliquer, supprimer ; langues, diplômes / certifications souhaités, permis, avantages) · Candidatures (mention « ✓ Profil vérifié », puce « Profils vérifiés », tri « Vérifiés d’abord » ; dossier avec le profil professionnel, jamais les documents des diplômes ; Retenir / Refuser avec un motif : le candidat est prévenu ; « Annuler la décision ») · Talents (profils validés et visibles, fiche Aperçu / Parcours / Avis, avis des entreprises `avisTalents` ; coordonnées seulement pour une entreprise validée) · Statistiques (vues des offres mesurées `vueOffre`, candidatures, taux) · Paramètres (ceux de l'espace pro, un seul code : `useOrganisation` ; Notifications : la liste et ses réglages, la cloche y mène).
- Barre du haut : celle d'un espace de travail (sans univers) ; la Consultation lui reste ouverte (client). Notifications : Paramètres › Notifications de son espace (`/notifications` y mène).
- Pas encore : pages publiques des entreprises.

## Espace pro : compte et sécurité
- Paramètres › Compte : nom, téléphone, e-mail et photo du compte enregistrés dans `comptes`.
- Paramètres › Sécurité : vrai changement de mot de passe (mot de passe actuel vérifié), double authentification enregistrée, fermeture d'une session (`sessionsActives`), activité ajoutée à `activiteSecurite`.
- « Assistance YIBOLO » et « Contacter le support » : demande enregistrée (`demandesAssistance`).

## Compte de la personne physique
- **Emploi** (décisions du 2026-12-03) : menu du compte Mon profil · Profil professionnel · Mes candidatures · Mes favoris · Notifications · Paramètres (`CadreMonCompte`).
  - **Profil professionnel** (`/profil-professionnel`, deux onglets) : poste recherché (un ou plusieurs métiers, domaines et spécialités : `metiers`, `domaines`, `specialites`, décision du 2026-12-04) ; parcours, diplômes / certifications (chacun avec son document, vu seulement par YIBOLO), expériences, compétences, langues, CV. Envoyé à YIBOLO (« En attente »), validé ou refusé par l'admin ; un changement de métier, de diplôme ou de CV le renvoie en vérification. Table `profilsPro`. En haut, un encadré dit que le profil validé est vu par les entreprises (recherche de talents) qui peuvent proposer un poste, ou qu'il est caché ; une offre a ses propres domaines, un ou plusieurs (`domaines`), choisis par l'entreprise parmi tous ceux de YIBOLO ; tout ce qui est saisi se retrouve sur la fiche du talent (espace entreprise) et dans l'admin.
  - **Postuler** (fenêtre en pleine page sur téléphone ; sur la fiche, « Postuler », le cœur et « Partager » dans une barre fixée en bas) : la personne joint **elle-même son CV** à chaque candidature, jamais repris du profil (décision du 2026-12-04) ; sans profil validé, une fenêtre d'abord (« Compléter mon profil » ou « Continuer ma candidature ») ; avec un profil validé, la candidature porte la mention « Profil vérifié ». Petite mention : une candidature envoyée ne se modifie plus. L'entreprise est prévenue (cloche). Pas d'alertes emploi.
  - **Mes candidatures** (`/candidatures`) : Envoyée, Retenue, Non retenue (avec le motif) ; une candidature en cours d'examen peut être retirée.
  - **Paramètres › Emploi** : profil visible, salaire, âge et nationalité, WhatsApp (`visibilite` du profil).
- **Mon espace** (`/mon-espace` : Aperçu · Mes préinscriptions · Mes permis · Mes avis) est **masqué** depuis le 2026-11-25 (code gardé, sans adresse), comme la préinscription et l'inscription en auto-école. Pages ouvertes, depuis le menu du compte ou la cloche : `/profil` (photo enregistrée dès qu'elle est choisie, nouveau numéro confirmé par code), `/parametres` (notifications par sujet et par canal, mot de passe, langue, suppression), `/notifications` (à la manière de Facebook : Toutes / Non lues, Nouvelles / Plus tôt).
- Réservé au rôle `utilisateur` : un visiteur va à `/connexion`, un compte école à son espace pro.
- Annuler un dossier, modifier ou supprimer un avis tient les compteurs à jour (`modules/compte/mon-espace/espaceActions.ts`).

## Inscription (comme yibolo-client)
- Personne physique : Vous → Votre accès → Code ; le compte est enregistré à l'envoi du code (`telephoneVerifie: false`) et connecté au bon code. École : « Créer un espace » → Infos → Documents (pièces, obligatoires) → espace pro, sans validation.
- Code OTP : `modules/compte/auth/components/VerificationCode.tsx` (6 cases, renvoi après 60 s, `authOtp.ts`).
- Code jamais saisi : la connexion affiche « Confirmez votre numéro » (nouveau code) ; puis la personne entre.
- Lieu : `ChampsLieu` (région → département → arrondissement → quartier).

## Formations : pas de validation
- Une formation enregistrée par l'établissement est **publiée tout de suite** : pas de brouillon (décision du 2026-12-01) ni de statut « En attente » (décision du 2026-11-27). Une pièce d'agrément ajoutée est « Validé » tout de suite.
