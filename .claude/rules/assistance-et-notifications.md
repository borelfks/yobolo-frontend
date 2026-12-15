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
- L'admin la traite (Assistance) ; sa **réponse arrive dans les notifications** de qui a écrit (personne : `/notifications` ; école : cloche de son espace pro).
- « Assistance YIBOLO » et « Contacter le support » de l'espace pro enregistrent aussi une demande.

## « Vous n’avez pas encore de site web ? » (école, entreprise)
- La fenêtre s'ouvre après l'enregistrement du profil sans site web (une fois par visite, plus jamais après une demande) : « Plus tard » ou **« Être contacté »** (`ModaleSiteWeb`, `useProposerSiteWeb`).
- « Être contacté » enregistre une **demande d'assistance** (sujet « Création d’un site web », `SUJET_SITE_WEB`) **au nom de l'école ou de l'entreprise, avec le contact du compte** (jamais « Visiteur »).
- **L'équipe la gère dans Assistance › À traiter** (décision du 2026-12-04), comme toute demande : seules les organisations qui ont cliqué « Être contacté » y figurent ; **pas d'onglet « Sites web »**, pas de liste de toutes celles sans site. La réponse arrive dans les notifications de l'organisation.

## Notifications
### Où elles se lisent
| Compte | Page | Cloche |
|---|---|---|
| Personne | `/notifications` | lien vers `/notifications` |
| École | Paramètres › Notifications de l'espace pro (`/notifications` y mène) | idem |
| Entreprise | Paramètres › Notifications de son espace (`/notifications` y mène) | idem |
| Admin | sa cloche dans l'admin | — |

### Comment elles se lisent
- Un **clic** la marque lue et ouvre ce dont elle parle ; « Tout marquer comme lu » ; Toutes / Non lues ; « Nouvelles » puis « Plus tôt ». Pas de bouton par notification.
- La cloche porte le nombre de non lues (« Notifications (3 non lues) » pour les lecteurs d'écran).
- Une notification arrive **toujours dans l'application** ; les réglages ne choisissent que **SMS** et **E-mail** (par sujet).

### Qui est prévenu de quoi
| Événement | Prévenu |
|---|---|
| Réponse à un commentaire, actualité d'un favori, nouveauté YIBOLO | la personne |
| Avis reçu | l'école |
| Réponse de l'assistance | qui a écrit |
| Candidature reçue | l'entreprise |
| Candidature acceptée (un entretien va lui être proposé) / mise en attente / recrutée / refusée (avec le motif) | la personne ou le consultant |
| Entretien proposé, nouveau créneau, entretien annulé par l'entreprise | le candidat |
| Entretien confirmé ou décliné par le candidat | l'entreprise |
| Entreprise validée / refusée | l'entreprise |
| Consultant validé / refusé (avec le motif) | le consultant |
| Profil professionnel validé / refusé | la personne |
| Correction d'un accord demandée par l'admin | l'école |
| Réservation payée, demande de consultation reçue, rendez-vous annulé ou reporté par le client, avis reçu | le consultant |
| Demande acceptée ou refusée, rendez-vous confirmé, annulé par le consultant, consultation terminée | le client (personne, consultant ; école dans sa cloche ; entreprise) |
| Paiement remboursé par YIBOLO | le client et le consultant |

- **Pas** de notification pour une formation publiée par l'école elle-même, ni pour des fonctions masquées (préinscription, session de permis).
- Écrire une notification : `notifier` (compte) / `notifierEcole` (`src/shared/utils/notifications.ts`), tables `notificationsCompte` et `notifications`.
