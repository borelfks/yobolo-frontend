# Comptes et accès

## Comptes (table `comptes` de la base)
| Rôle | Nom | Établissement | Première page |
|---|---|---|---|
| `utilisateur` | Jean Dupont (personne physique) | — | `/accueil` |
| `ipes` | IPC Yaoundé | `ipc` | `/accueil` |
| `cfp` | CFP du BTP | `cfp-btp` | `/accueil` |
| `autre` | Centre de Langues Global (centre linguistique) | `langues` | `/accueil` |
| `autre` | Conduite Plus (auto-école) | `conduite-plus` | `/accueil` |
| `entreprise` | SCD (Société Camerounaise de Distribution, validée), AgriSud Cameroun (en attente) | `entrepriseId` : `scd`, `agrisud` | `/accueil` |
| `consultant` | Alain Tchana (vérifié), Hélène Ndjock (en attente) | `consultantId` : `expert-tchana`, `expert-ndjock` | `/accueil` |
| `administrateur` | Mireille Atangana (super administratrice), Patrick Essomba, Carine Fouda (équipe YIBOLO) | — | `/admin` |

- **Tous les comptes arrivent sur l'accueil connecté** (`accueilDuCompte` : `/accueil`, `/admin` pour l'équipe YIBOLO) ; une école ouvre son espace pro depuis le menu du compte ou « École », une entreprise le sien depuis « Emploi ». « Mes favoris » : personne physique et école (offres seulement). Une école lit les offres d'emploi (« Emploi ») sans postuler (décision du 2026-12-04).
- **Favoris, candidatures, profil professionnel, avis, demandes** : tout ce qui appartient à un compte porte son `compteId` ; deux comptes du même navigateur ne partagent rien.
- **Un compte = un espace.** Pas de changement de rôle : on change de compte en se déconnectant puis en se reconnectant.
- Session : `useSession()` (`modules/compte/auth/hooks/useSession.tsx`) garde l'identifiant du compte sous `yibolo:compte` ; le compte est lu dans la base. À la première visite : **visiteur non connecté**.
- L'établissement de l'espace pro : `useMonEcole()` (celui du compte ; l'IPC par défaut).

## Connexion (`/connexion`)
1. Identifiant (e-mail ou téléphone) + mot de passe, validés par zod ; n'importe quelles valeurs valides sont acceptées.
2. L'identifiant (e-mail ou téléphone) et le mot de passe sont **vérifiés dans la base** (mot de passe haché, `shared/utils/motDePasse.ts`). Comptes de départ : `jean.dupont@exemple.cm` (Personne physique), `contact@ipc.cm` (École – IPES), `contact@cfp-btp.cm` (École – CFP), `contact@langues.cm` (École – Autre), `contact@conduiteplus.cm` (Auto-école), tous avec le mot de passe `yibolo2026`. Erreur : « Identifiant ou mot de passe incorrect. ».
3. Après connexion : message « Bienvenue, … ! » et arrivée sur la première page du compte.
4. « Mot de passe oublié ? » : page `/mot-de-passe-oublie` (comme yibolo-client) : numéro du compte → code à 6 chiffres (affiché à l'écran, faute de SMS sans serveur) → nouveau mot de passe enregistré (haché). « Se souvenir de moi » coché : la session reste après fermeture du navigateur ; sinon elle s'arrête (stockage de la visite). « Continuer sans compte » mène à l'accueil.

## Inscription (`/inscription`)
1. **Profil** : École, Consultant, Entreprise, Personne physique (« École », plus « École / IPES », décision du 2026-11-30). **Tous sont ouverts** : École, Personne physique, Entreprise (depuis le 2026-12-02) et Consultant (depuis le 2026-12-07).
2. **Infos** : raison sociale ou nom, téléphone, e-mail, région, ville, quartier, mot de passe (8 caractères) + confirmation.
3. **Documents** (obligatoires) : école : au moins un accord de création et un accord d'ouverture, chacun avec son autorité, son numéro, ses dates et son document (`ListeAccords`, table `accordsEtablissement`), puis le NIU et son certificat.
4. **« Créer mon compte »** : le compte (statut « Validé ») et son établissement sont enregistrés, et l'école **entre directement dans son espace professionnel**. **Pas de validation par YIBOLO** (décision du 2026-11-27). Le compte est enregistré dès l'envoi du code ; un e-mail déjà utilisé est refusé.

## Accès
| Situation | Résultat |
|---|---|
| Compte sans établissement sur `/pro/ecole…` | → `/connexion?espace=ecole` |
| Visiteur sur la landing, « Aide et contact », « Conditions générales », la connexion, l'inscription, le mot de passe oublié, une adresse inconnue | ouvertes, avec la navigation de la landing (en-tête et pied de page) |
| Visiteur sur toute autre page (annuaires, fiches, formations, auto-écoles, accueil connecté, favoris, Consultation, Emploi…), y compris depuis une carte ou la recherche de la landing | → `/connexion?retour=<page>`, puis la page demandée une fois connecté (`GardeConnexion`, décision du 2026-11-30) |
| Compte qui n'est pas de l'équipe YIBOLO sur `/admin` | « Accès refusé » |
| Administrateur sur une page du site | → `/admin` |
| Compte (ou établissement) suspendu par l'équipe YIBOLO | connexion refusée : « Ce compte est suspendu par YIBOLO… » |
| « Se déconnecter » | → `/connexion` |

- Menu du compte (canevas « Menu du compte ouvert ») : en tête, le nom et « Voir mon profil » (personne) ou « Voir ma page publique » (école).
  - Personne : Profil professionnel · Mes consultations · Mes candidatures · Mes favoris · Paramètres · Aide et contact · Se déconnecter.
  - École : Profil de l'établissement · Statistiques · Mes favoris (`/pro/ecole/favoris`) · Consultations (`/pro/ecole/consultations`) · Paramètres (de l'espace pro) · Aide et contact · Se déconnecter.
  - Entreprise : Mon espace entreprise · Offres d'emploi · Candidatures · Consultations (`/pro/entreprise/consultations`) · Aide et contact · Se déconnecter.
  - Consultant : voir ci-dessous ; « Mes consultations » (`/mes-consultations`) y est aussi : un consultant peut être client d'un autre consultant.
  - On donne un avis depuis l'onglet Avis d'une fiche (« Donner mon avis »).
- « Voir ma page publique » ouvre un **aperçu** de la fiche de l'école : sans actions, seulement la navigation et « Répondre » aux avis (voir [avis-et-favoris.md](avis-et-favoris.md)).
- Il n'y a pas de vraie sécurité (pas encore d'API) : ces gardes servent la démonstration. Ne pas ajouter de logique d'authentification réelle.

## Consultant (univers Consultation, décision du 2026-12-07)
- Un consultant est **une personne** (décision du 2026-12-07, dans l'application le 2026-12-08) : pas de cabinet, pas de RCCM.
- Inscription en **5 étapes** : Profil « Consultant » → **Infos** (prénom, nom, civilité, nationalité, « Où êtes-vous situé ? », adresse, téléphone et WhatsApp, e-mail, mot de passe) → **Activité** (titre professionnel, **un ou plusieurs domaines d'expertise** (`domainesExpertise`), années d'expérience, **ce qu’il propose** (consultations, formations ; au moins un), **mode d’intervention** (en ligne, en présentiel, sur site ; au moins un), langues de travail (`languesEmploi`), « À propos de moi » facultatif ; « Recevoir le code » enregistre le compte) → Code → **Justificatifs** (pièce d'identité : type, numéro, fin de validité et document ; CV ; au moins un diplôme / certification avec son document ; attestation de travail facultative ; NIU et son certificat ; case « Je certifie l'exactitude… »). `InfosConsultant` (étapes Infos et Activité, un seul formulaire), `JustificatifsConsultant`, `creerConsultant` ; listes : `PRESTATIONS_CONSULTANT`, `PIECES_IDENTITE` (`shared/utils/consultation.ts`).
- Tout ce qu'il saisit se voit dans sa fiche de l'admin (Informations, Documents) ; une fois validé, son titre professionnel est la ligne sous son nom sur l'accueil (colonne « Experts », auteur d'une publication).
- Le consultant est enregistré dans `experts` (la même table que les experts de l'accueil) **« En attente »** ; le compte (`role: 'consultant'`, `consultantId`) arrive sur l'accueil connecté. Il n'est **montré sur le site** (`useExperts`) qu'une fois **validé par l'admin** (Utilisateurs › Consultants › fiche › Documents : Valider, ou Refuser avec un motif ; « À traiter » et compteur rouge) ; il en est prévenu (notification). Les experts de départ sans statut sont validés.
- **Emploi** (décision du 2026-12-08) : il lit les offres et **postule sans profil professionnel** (pas de fenêtre « Compléter mon profil » ; vérifié par YIBOLO, sa candidature porte « Profil vérifié », qui suit sa vérification : validé après avoir postulé, il le porte aussi, et son titre professionnel) ; il suit **Mes candidatures** ; « Mon espace emploi » à droite des offres (sans profil professionnel) ; le profil professionnel ne le concerne pas. Il lit aussi les écoles, comme une personne.
- **Son espace** (`/pro/consultant`, depuis le 2026-12-10 ; organisé comme sur les images le 2026-12-13) : Tableau de bord · Mon profil · Mes services · Agenda & Rendez-vous · Salle de consultation · Demandes de prestations · Mes clients · Revenus & Paiements · Avis & Réputation · Statistiques · Paramètres (voir [consultation.md](consultation.md)). Menu du compte : « Voir ma page publique » (son aperçu) · **Mon espace consultant** · Mes publications · Mes candidatures · Mes favoris · Notifications · Aide et contact · Se déconnecter (son titre professionnel sous son nom) ; ses pages de compte (`CadreMonCompte`) : Mes publications · Mes candidatures · Mes favoris · Notifications ; **publications** réservées aux consultants vérifiés (voir [consultation.md](consultation.md)) ; **Mes favoris** comme une personne (`/favoris` : formations, établissements, offres, publications) ; ses notifications sur `/notifications`. Il donne un avis sur une école comme une personne (voulu, 2026-12-08).
- Un consultant **suspendu** par l'admin ne se connecte plus et disparaît de la colonne « Experts » avec ses publications (`useExperts`).
- `/profil-professionnel` le mène aux offres ; `/profil`, `/parametres`, `/pro/ecole…`, `/pro/entreprise…` et `/admin` ne sont pas pour lui ; `/pro/consultant` n'est que pour lui.
- **Ses Paramètres** (`/pro/consultant/parametres`, 2026-12-10) : Compte, Sécurité, Notifications (SMS / e-mail), Encaissement, Préférences (voir [consultation.md](consultation.md)) ; sa photo se change dans Mon profil.

## Entreprise (univers Emploi, décision du 2026-12-02)
- Inscription : Profil « Entreprise » → Infos (raison sociale, sigle, un ou plusieurs domaines d'activité (`domaines`), taille, responsable, téléphone, e-mail, siège, mot de passe) → Code → Documents (RCCM : numéro, date, extrait ; NIU et son certificat). L'entreprise est enregistrée **« En attente »** (table `entreprises`) et entre dans son espace (`/pro/entreprise`).
- **Validée par l'admin** (Utilisateurs › Entreprises › fiche de l'entreprise : Valider, ou Refuser avec un motif ; les entreprises à valider sont signalées dans le menu et dans « À traiter » de la Vue d'ensemble) ; l'entreprise en est prévenue (cloche). Tant qu'elle n'est pas validée, elle complète son profil mais **ne publie pas d'offre** (bandeau, bouton désactivé).
- Espace : Tableau de bord · Profil de l'entreprise (Informations générales, Coordonnées, Documents en lecture ; sans site web : « Vous n’avez pas encore de site web ? », comme une école) · Offres d'emploi (Gérer, Publier : publiée tout de suite, fermée par l'entreprise ou à sa date limite, dupliquer, supprimer ; langues, diplômes / certifications souhaités, permis, avantages) · Candidatures (mention « ✓ Profil vérifié », puce « Profils vérifiés », tri « Vérifiés d’abord » ; dossier avec le profil professionnel, jamais les documents des diplômes ; Retenir / Refuser avec un motif : le candidat est prévenu ; « Annuler la décision ») · Talents (profils validés et visibles, fiche Aperçu / Parcours / Avis, avis des entreprises `avisTalents` ; coordonnées seulement pour une entreprise validée) · Statistiques (vues des offres mesurées `vueOffre`, candidatures, taux) · Paramètres (ceux de l'espace pro, un seul code : `useOrganisation` ; Notifications : la liste et ses réglages, la cloche y mène).
- Barre du haut : « Emploi » ouvre son espace ; « École » reste l'annuaire (une entreprise voit les écoles et les publications). Notifications : Paramètres › Notifications de son espace (`/notifications` y mène).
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
- Personne physique : Profil → Vous → Votre accès → Code ; le compte est enregistré à l'envoi du code (`telephoneVerifie: false`) et connecté au bon code. École : Profil → Infos → Code → Documents (pièces, obligatoires) → espace pro, sans validation.
- Code OTP : `modules/compte/auth/components/VerificationCode.tsx` (6 cases, renvoi après 60 s, `authOtp.ts`).
- Code jamais saisi : la connexion affiche « Confirmez votre numéro » (nouveau code) ; puis la personne entre, l'école reprend `/inscription` à l'étape des pièces (`state.reprise`).
- Lieu : `ChampsLieu` (région → département → arrondissement → quartier).

## Formations : pas de validation
- Une formation enregistrée par l'établissement est **publiée tout de suite** : pas de brouillon (décision du 2026-12-01) ni de statut « En attente » (décision du 2026-11-27). Une pièce d'agrément ajoutée est « Validé » tout de suite.
