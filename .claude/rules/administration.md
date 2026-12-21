# L'administration : ce que fait chaque rubrique

L'architecture (un seul code, une seule connexion, une seule base) est dans [front-et-admin.md](front-et-admin.md). Ici : **ce que l'équipe YIBOLO fait**, et comment ses décisions se voient sur le site. Code : `src/modules/admin/<rubrique>/`, adresse `/admin`.

## L'équipe
- Les membres sont des comptes de rôle `administrateur` (champ `equipe`). Deux rôles : **super administrateur** et **administrateur**.
- **Un administrateur peut tout faire, sauf gérer l'équipe.** Seul le super administrateur ajoute, nomme, désactive ou retire des membres (rubrique Équipe).
- Seul un membre « Actif » entre ; un membre invité (`y.tchoupo@yibolo.cm`) ou désactivé n'entre pas. Sa double authentification est respectée à la connexion.
- Chaque action est notée au **journal** par `ajouterAuJournal` (`modules/admin/journal.ts`) ; Paramètres › Journal d'activité.

## Les rubriques (menu latéral, dans l'ordre)
| Rubrique | Ce qu'on y fait |
|---|---|
| **Vue d'ensemble** | chiffres clés (comptes, **Écoles** dont auto-écoles, publications, visites, signalements), nouveaux comptes, comptes par type, établissements par région ; **« À traiter »** : entreprises à valider, profils professionnels à valider, consultants à valider, expertises et documents de consultant à vérifier, signalements, demandes d'assistance ; export PDF |
| **Statistiques** | onglets École, Emploi, **Consultation**, Accueil, Comptes ; période ; tout est calculé ou mesuré |
| **Utilisateurs** | Personnes · **Écoles** (avec les puces « Centres linguistiques » et « Auto-écoles » ; `/admin/utilisateurs/auto-ecoles` ouvre cette puce) · Consultants · Entreprises ; une **fiche complète** pour chacun ; compteur rouge sur le menu (entreprises, profils et consultants en attente) ; Écoles et Entreprises ont une carte **« Sans site web »** (nombre sur le total montré, et combien ont demandé « Être contacté » ; suit la puce ou le filtre choisi) |
| **Consultations** | rendez-vous, demandes de consultation (taux d'acceptation), **missions** (étapes payées), **formations** (sessions, inscrits sur les places, prix d’une place, état), **avis** sur les consultants (masquer, rétablir), paiements (encaissé, part de YIBOLO, reversé aux consultants) ; **« Rembourser »** un paiement avec un motif (rendez-vous à venir annulé, client et consultant prévenus, journal) |
| **Modération** | Publications (filtre « Domaine » à choix multiple), Avis, Commentaires, Contenus des écoles, **Offres d'emploi** : masquer, rétablir, supprimer ; **« Voir »** dans chaque onglet ouvre le contenu **tel que le site le montre** (`ApercuDuContenu`) ; une **publication** et une **offre d'emploi** s'ouvrent **en pleine page** (fenêtre qui prend tout l'écran, comme leur page sur le site ; aussi depuis la fiche d'un consultant et l'onglet Offres de la fiche d'une entreprise) : publication avec ses photos, vidéos, document, domaines, sujets, texte mis en forme et ses chiffres ; actualité avec son image, son texte et sa date limite ; document à ouvrir ; photo ou vidéo ; avis avec sa note, l'établissement et la réponse de l'école ; commentaire avec sa publication (et celui auquel il répond) ; le motif s'il est masqué |
| **Signalements** | à traiter / traités ; décision écrite sur chaque signalement reçu (`signalements`, `signalementsAvis`) |
| **Assistance** | demandes du formulaire « Aide et contact » : à traiter / traitées, réponse (la personne la reçoit dans ses notifications, l'école dans la cloche de son espace pro), « Rouvrir » ouvre le champ de réponse ; une demande « Être contacté » (site web) arrive dans **« À traiter »** comme les autres, au nom de l'école ou de l'entreprise (filtre par sujet « Création d’un site web ») ; **pas d'onglet à part** |
| **Référentiels** | Domaines d'activité · Sujets · Formations (nomenclature en arbre) · Diplômes · Permis · Emploi · Galerie · Découpage géographique |
| **Fonctionnalités à venir** | ouvrir un univers ou un type de compte : En préparation · En test (l'équipe seule) · Ouvert |
| **Équipe** | membres, rôles, invitations (super administrateur seulement) |
| **Paramètres** | Mon compte · Sécurité (mot de passe, **double authentification**, sessions) · Notifications (par sujet et par canal : SMS, e-mail) · Préférences · Plateforme · Journal d'activité |

## Les fiches de l'admin : tout ce qui a été saisi
Le porteur du projet veut que l'admin voie **toutes** les informations, documents compris (décision du 2026-11-27).
- **Personne** : Informations (dont la carte **« Espaces »** : ceux qu'elle a créés et ceux où elle est invitée), Activité, **Profil professionnel** (métiers, domaines, spécialités, diplômes avec leurs documents, CV ; Valider / Refuser avec motif), **Candidatures**, Historique.
- **École** : Informations (tout ce que l'école a saisi à l'inscription et dans son profil), **Documents** (accords « À vérifier » → « Marquer vérifié » ou « Demander une correction » qui prévient l'école ; certificat du NIU ; badge « Établissement vérifié » à retirer ou rendre), Formations (masquer, rétablir), Contenus, Avis (masquer), Équipe (retirer un accès), Statistiques, Signalements, Historique.
- **Auto-école** : Documents, Permis & tarifs, Planning, Contenus, Avis, Statistiques.
- **Entreprise** : Informations (domaines, coordonnées, validation), Documents (RCCM, NIU), Offres, Candidatures, Historique ; Valider / Refuser (motif), Suspendre dans l'en-tête.
- **Consultant** (expert) : Informations (un ou plusieurs domaines ; pour un consultant inscrit, tout ce qu'il a saisi), **Documents** (consultant inscrit : pièce d'identité avec son type, son numéro et sa fin de validité, CV, diplômes / certifications, attestation de travail s'il l'a jointe, NIU ; Valider / Refuser avec motif dans l'en-tête) ; ses Informations montrent aussi civilité, nationalité, titre, expérience, ce qu’il propose (consultations, formations), son mode d’intervention, langues et « À propos de moi », **Expertises** (Valider, Refuser avec motif ; validée, elle paraît sur sa page), **Services** (Masquer, Rétablir), Publications, **Candidatures** (ses candidatures aux offres, comme une personne), Historique ; Documents montre aussi les « Documents ajoutés depuis l’inscription » (Valider, Refuser). Liste : colonne « Vérification », carte « À vérifier », « Examiner » ouvre ses documents.
- « Voir » d'une liste ouvre la fiche (jamais l'onglet de la liste gardé dans l'adresse).
- **« Voir la page publique »** d'une école ou d'une auto-école, et « Voir » d'une formation : la fiche s'ouvre **dans le cadre de l'admin** (son menu reste), à l'adresse `/admin/apercu/ecoles/…`, en **aperçu en lecture seule** comme celui de l'école (bandeau « Aperçu de la page publique… · Retour à l'administration », qui ramène à la fiche de l'admin d'où il est parti ; pas d'avis, de favori, de signalement, de réponse ni de contact) ; ses onglets, ses formations et ses permis restent dans l'aperçu (`PrefixeLiens`).
- **L'admin n'ouvre pas les pages du site** (un administrateur y est renvoyé à `/admin`) : un contenu se lit dans l'admin même, par la fenêtre d'aperçu (`VoirContenu`, Modération, Signalements, fiche d'une école › Contenus, fiche d'un consultant › Publications). Les vues d'une publication sont celles du site (`nombreDeVues`).

## Les décisions qui agissent sur le site
| Décision | Effet sur le site |
|---|---|
| Masquer un contenu (publication, avis, commentaire, actualité, document, média, formation, offre) | il disparaît pour tous (`moderations`, `useVisibles`) |
| Suspendre un compte, un établissement, une auto-école | une **personne** suspendue ne se connecte plus (« Ce compte est suspendu par YIBOLO… ») ; un **espace** suspendu (école, entreprise, consultant) reste grisé dans « Mes espaces » de sa personne (« Suspendu par YIBOLO »), on n'y entre plus ; l'établissement disparaît des annuaires et de sa fiche ; un consultant disparaît de la colonne « Experts » avec ses publications (`statutsComptes`, `useExperts`) |
| Valider / refuser une entreprise | elle publie (ou non) ses offres ; elle est prévenue |
| Valider / refuser un consultant | il est montré (ou non) sur le site ; il est prévenu |
| Valider / refuser un profil professionnel | il devient visible des entreprises (Talents) et ses candidatures portent « Profil vérifié » ; la personne est prévenue |
| Demander une correction d'un accord | l'école est prévenue ; l'accord est « À vérifier » |
| Retirer le badge « Établissement vérifié » | il disparaît de la fiche et des listes |
| Désactiver un élément d'un référentiel | il n'est plus proposé (création d'une formation, titres de galerie, domaines, langues) ; un élément **utilisé** ne se supprime pas (« Utilisé par … ») |
| Rembourser un paiement de consultation | le client est remboursé, le rendez-vous à venir est « Annulé par YIBOLO » ; client et consultant prévenus |
| Répondre à une demande d'assistance | la réponse arrive dans les notifications de qui a écrit |

## Référentiels
- **Domaines d'activité** : **une seule liste**, pour les experts, les entreprises, les offres et les profils professionnels (`domainesExpertise`) ; « Utilisé par » compte chacun. Les **domaines de formation** des écoles sont **ceux de la nomenclature** (onglet Formations) : le domaine d'une formation est celui de sa filière, calculé à la lecture (`useFormations`, `domaineSelonNomenclature`) ; un domaine renommé l'est partout. Plus de liste à part (table `domaines` retirée le 2026-12-21).
- **Formations** : secteur › domaine › filière › spécialité › option, en arbre ; la fiche de l'élément ouvert (chiffres, enfants, formations publiées) ; ajouter, renommer, désactiver. Un **domaine** et une **filière** ont une **icône et une couleur**, choisies à l'ajout ou en renommant (proposées d'après le nom, aperçu tel que le site le montre, `ChoixApparence`) : le site les montre à côté de la filière (filtres, page « Filières »).
- **Diplômes** : chaque diplôme a aussi son **icône et sa couleur** (même choix) : la carte du diplôme sur la page « Diplômes » des écoles.
- **Emploi** : langues tenues par l'admin (`languesEmploi`) ; contrats, niveaux, expériences, fonctions : listes fixes avec leur usage.
- **Galerie** : titres des albums des établissements et des auto-écoles (`rubriquesGalerie`).
- **Découpage géographique** : région › département › arrondissement en cascade (le lieu ouvert dans l'adresse, `?lieu=`), avec le nombre d'établissements de chaque lieu ; jamais « établissements placés ici » écrit à côté.

## Règles de l'admin
- Même design, mêmes composants, mêmes règles que le site ; la barre du haut de l'admin a la même apparence que celle du site.
- Une **auto-école est une école** : un seul total « Écoles », une seule liste.
- Pagination partout où une liste peut grandir.
- Le site n'importe jamais `modules/admin`.
