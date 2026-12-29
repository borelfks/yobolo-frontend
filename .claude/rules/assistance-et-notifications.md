# Assistance, bulle d'aide et notifications

## Bulle d'aide (chat)
Décisions du 2026-11-30. Code : `modules/pages/components/assistance/` (`BulleAide`, `ChatAide` chargé à la demande).
1. Un bouton rond **en bas à droite**, sur toutes les pages des cadres public, pro et entreprise (Aide et contact comprise) ; il remonte au-dessus d'un pied de formulaire collé en bas.
2. Le chat (400 px ; tiroir sur téléphone) : « YIBOLO · Assistant YIBOLO · disponible 24/7 », menu (nouvelle conversation, historique), fermer.
3. La personne **écrit** sa question ; « YIBOLO écrit… » puis la réponse **se déroule** comme si quelqu'un l'écrivait, tirée des questions fréquentes de l'aide.
4. « Comment puis-je vous aider ? » propose **3 questions directes** (celles de la page d'abord, pas celles déjà posées) ; pas de rubrique « Questions fréquentes ».
5. **L'équipe ne répond pas dans le chat.** Sans réponse toute prête : un bouton « Écrire à l'assistance YIBOLO » mène au **formulaire** de la page Aide et contact (défilement jusqu'au formulaire), la question déjà écrite (`?question=…#aide-contact`).
6. Messages séparés par jour (« Aujourd'hui », « Hier », date) ; pas de crayon ni de boutons inutiles.
7. Conversation gardée par compte (`compte:<id>`) ou par navigateur pour un visiteur (`visiteur:<id>`, `yibolo:aide-visiteur`) dans `messagesAssistance`.

## Aide et contact (`/aide`)
- Page gardée (même avec la bulle) : thèmes, questions, formulaire (sujet, message, e-mail ou téléphone ; dès qu'un numéro est tapé, la case « +237 » apparaît).
- Une demande s'enregistre dans `demandesAssistance` (avec le compte s'il est connecté) ; le formulaire reste affiché après l'envoi (message éphémère, message vidé).
- L'admin la traite (Assistance) ; sa **réponse arrive dans les notifications** de qui a écrit (personne : Paramètres › Notifications ; école : cloche de son espace pro).
- « Assistance YIBOLO » et « Contacter le support » de l'espace pro enregistrent aussi une demande.

## « Vous n’avez pas encore de site web ? » (école, entreprise)
- La fenêtre s'ouvre après l'enregistrement du profil sans site web (une fois par visite, plus jamais après une demande) : « Plus tard » ou **« Être contacté »** (`ModaleSiteWeb`, `useProposerSiteWeb`).
- « Être contacté » enregistre une **demande d'assistance** (sujet « Création d’un site web », `SUJET_SITE_WEB`) **au nom de l'école ou de l'entreprise, avec le contact du compte** (jamais « Visiteur »).
- **L'équipe la gère dans Assistance › À traiter** (décision du 2026-12-04), comme toute demande : seules les organisations qui ont cliqué « Être contacté » y figurent ; **pas d'onglet « Sites web »**, pas de liste de toutes celles sans site. La réponse arrive dans les notifications de l'organisation.

## Notifications
### Où elles se lisent
**Une seule table** (`notificationsCompte`) et **une seule liste** (`ListeNotifications`, `shared/blocs/Notifications.tsx`) pour tous les comptes (décision du 2026-12-15 ; avant, les écoles avaient une table à part dont les notifications ne menaient nulle part).
| Compte | Page | Cloche |
|---|---|---|
| Personne | Paramètres › Notifications (`/parametres/notifications` ; `/notifications` y mène ; leurs réglages dans Préférences, 2026-12-28) | idem |
| Consultant | Paramètres › Notifications de son espace (`/notifications` y mène, 2026-12-28) | idem |
| École (et auto-école) | Paramètres › Notifications de l'espace pro (`/notifications` y mène) | idem |
| Entreprise | Paramètres › Notifications de son espace (`/notifications` y mène) | idem |
| Admin | sa cloche dans l'admin (signalements à traiter) | — |

Chaque espace (école, entreprise, consultant) est un compte : ses notifications portent son identifiant ; « Mes espaces » d'une personne invitée montre les non lues de ces espaces.

### Comment elles se lisent
- Un **clic** la marque lue et ouvre ce dont elle parle (`vers`) ; « Tout marquer comme lu » ; Toutes / Non lues ; « Nouvelles » puis « Plus tôt ». Pas de bouton par notification.
- Sa date est **le moment où elle est arrivée** (`le`), affiché « il y a 2 heures », « hier », puis la date, dans la langue choisie (`dateRelative`) ; jamais un texte figé.
- La cloche porte le nombre de non lues (« Notifications (3 non lues) » pour les lecteurs d'écran).
- Une notification arrive **toujours dans l'application** ; les réglages ne choisissent que **SMS** et **E-mail** (par sujet).
- Son texte est écrit **en français** (une donnée, comme le reste de la base).

### Qui est prévenu de quoi
| Événement | Prévenu | Elle ouvre |
|---|---|---|
| Réponse à son commentaire ; **commentaire sur sa publication** (consultant) | la personne | la publication |
| **Actualité d'un établissement gardé en favori** | les personnes qui l'ont en favori (pas celle qui publie) | l'onglet Informations de la fiche |
| Avis reçu (établissement **et auto-école**) | l'école | l'onglet Avis de sa fiche (aperçu, « Répondre ») |
| Réponse de l'assistance | qui a écrit (personne ou espace) | Aide et contact |
| Correction d'un accord demandée par l'admin | l'école | Profil › Agrément & documents |
| Invitation dans un espace | la personne invitée | l'espace |
| Candidature reçue | l'entreprise | la page de l'offre |
| Candidature retirée par le candidat (2026-12-29) | l'entreprise | ses candidatures pour l'offre |
| Candidature acceptée / mise en attente / recrutée / refusée (avec le motif) | le candidat | Mes candidatures |
| Entretien proposé, nouveau créneau, entretien annulé par l'entreprise | le candidat | la page de l'entretien |
| Entretien confirmé ou décliné par le candidat | l'entreprise | l'entretien |
| Entreprise validée / refusée ; consultant validé / refusé ; profil professionnel validé / refusé | l'espace ou la personne | son espace, son profil |
| Événements de la Consultation (demande, réservation, mission, devis, avis, remboursement…) | le consultant ou le client (école et entreprise dans leur espace) | la demande, le rendez-vous, la mission |
| Rendez-vous proposé par le consultant (à payer ; gratuit et confirmé pour une réunion d’échange ou un cadrage de mission) ; convention proposée, **modifiée** (sa version et le résumé des modifications) | le client | le rendez-vous, la mission |
| Convention signée par le client (étape 1 payée), modification demandée, convention refusée | le consultant | la mission |
| Inscription à une session de formation, désinscription | le consultant | les sessions de la formation |
| Session de formation annulée par le consultant (avec le motif ; place remboursée) | chaque inscrit | « Mes formations » |
| Nouvelle session d'une formation gardée en favori | les personnes qui l'ont en favori | la page de la formation |
| **Contenu masqué par YIBOLO** (publication, avis, commentaire, formation, actualité, document, photo, offre, service), avec le motif ou le message réécrit dans « Masquer le contenu » | son auteur | ce contenu dans son espace |
| **Compte suspendu par YIBOLO, puis rouvert** (école, entreprise, consultant) | le compte lui-même (il la lit à sa réouverture) | ses notifications |

- **Pas** de notification pour ce qu'on vient de faire soi-même (candidature envoyée, formation publiée), ni pour des fonctions masquées (préinscription, session de permis).
- Écrire une notification : `notifier` (un compte), `notifierEcole`, `notifierEntreprise`, `notifierConsultant`, `notifierLesFavoris` (`src/shared/utils/notifications.ts`) ; la date est mise par la fonction.
