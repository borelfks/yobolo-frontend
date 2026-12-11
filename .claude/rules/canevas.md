# Le canevas YIBOLO

Le canevas (https://claude.ai/artifact/NjiiJZFXZ9LH5jKMFLJU7a) est la **référence visuelle** de chaque écran, à 1440 px et à 390 px. Ses sources de travail sont dans le dossier temporaire `canvas/`, **jamais dans le projet**.

## Deux canevas
- **Canevas YIBOLO** (ci-dessus) : École, Emploi, comptes, pages publiques, admin.
- **Canevas de la Consultation** (https://claude.ai/artifact/2UEfewUTViBNUYDFa5cDRk, depuis le 2026-12-07) : tout l'univers Consultation. Ses pages :
  1. **Inscription et connexion du consultant** : Profil · Infos · Activité · Code · Justificatifs (et « envoi à vide »), connexion, « Confirmez votre numéro », accueil, menu du compte, notification ; admin : « À traiter », liste, fiche (Informations, Documents), refus.
  2. **Le consultant : École et Emploi** (dans l'application) : École ; offres et « Mon espace emploi », offre, « Postuler », Mes candidatures, la candidature vue par l'entreprise, « Mes favoris ».
  3. **Publications du consultant** (canevas le 2026-12-08, puis dans l'application le même jour ; planches recopiées de l'application, version 38 : formulaire en deux colonnes, domaines et sujets en listes, photos et vidéos mélangées, et une rangée « 4. Dans l'administration » : modération, « Voir la publication » en pleine page, signalements, fiche du consultant) : publier (fenêtre, images, vidéo, document, brouillon, envoi à vide, consultante en attente), dans le fil (publication parue, sa page, visionneuse, vidéo, document, menu de l'auteur, un lecteur), gérer (« Mes publications », modifier, supprimer, menu du compte).
  4 à 9. **L'univers Consultation entier** (lots 1 à 7, canevas seulement) : trouver un consultant ; son espace ; demander, réserver, payer ; rendez-vous et salle ; la mission ; clients, revenus, réputation, administration (voir [consultation.md](consultation.md)).
  Les pages « Page 1 », « Page 2 » et « Page 6 » (planches « Artboard 1 ») sont celles du porteur du projet : ne pas y toucher.
  Sources des pages 4 à 9 : une copie temporaire de l'application avec le module `consultation` (dossier temporaire `proto/`, port 5198), scripts `cc2/gen/` (lots 1 à 6) et `lot7/gen/` (lot 7).
  Sources de travail : dossier temporaire `canevas-consultation/` (`gen/capturer.cjs`, `gen/ranger*.py`).

## Jusqu'à nouvel ordre : le canevas d'abord (décision du 2026-12-07)
Le porteur du projet : « à partir de maintenant c'est le canevas jusqu'à nouvel ordre ». Pour la **Consultation** :
1. Une **nouvelle** demande se fait d'abord en **planches** (« canevas uniquement » : ne pas toucher à l'application).
2. Il les **valide** et dit ce qu'il garde (« vas-y implémente », « je confirme emploi uniquement » : seulement cette partie).
3. On l'**implémente** dans l'application, on vérifie, on commite.
4. On **remet le canevas à jour** à partir de l'application (« mets à jour le canevas »).
Une correction ou un ajout qu'il demande directement dans l'application (« implémente aussi mes favoris ») se fait dans l'application, puis le canevas suit.

**Fabriquer des planches d'écrans qui n'existent pas encore** sans toucher au projet : une **copie temporaire** de l'application dans le dossier temporaire (`git archive HEAD`, puis le dossier `node_modules` relié par une jonction, `mklink /J`), modifiée et lancée sur le port **5198** ; les planches en sont copiées (`BASE` du script). Le dépôt ne change pas. Ne jamais supprimer ce dossier avec `rm -rf` sans retirer d'abord la jonction (elle mène au vrai `node_modules`).

## Ordre de travail (habituel)
1. **L'application d'abord.** Un changement se fait dans l'application ; le porteur du projet le regarde et le valide.
2. **Le canevas ensuite**, quand il le demande (« mets le canevas à jour »), à partir des écrans validés.
3. On **continue le même canevas** : jamais un nouvel artefact (« pas une nouvelle artefact, continue avec … »).

## Comment faire une planche
1. **En HTML, jamais en capture d'image** (décision du 2026-12-03) : copier le DOM et le CSS des vrais écrans de l'application (Playwright), remplacer les photos par des blocs neutres, puis changer le contenu avec des copies des pièces déjà présentes.
2. **Une planche par onglet et par page**, en ordinateur **et** en téléphone ; montrer le contenu de chaque onglet, pas seulement le premier.
3. **Les composants existants d'abord** : une nouvelle planche part des écrans déjà faits (annuaire, fiche, formation, « Donner mon avis », Mon profil, Mes favoris, espace pro). Pas de nouvelle carte, bannière ou colonne inventée.
4. Rangées **dans l'ordre du parcours**, page cohérente, pas éparpillée.
5. Ce qui a été validé dans l'application (écoles : IPES, CFP, Autres, auto-école ; personne physique) doit se retrouver **à jour** dans le canevas.
6. Ne pas toucher à ce qu'il a demandé de garder tel quel (ex. : les planches de **recherche** de la personne physique qu'il a modifiées lui-même, à implémenter plus tard).

## Contraintes techniques
- Le canevas tient **512 fichiers** au plus (planches + `canvas.json`) : retirer d'abord les planches inutiles, dans le premier envoi (un fichier mis à `null`).
- Publier **par lots** de 40 planches au plus (un lot de 65 a échoué) ; `canvas.json` (titres, places, hauteurs) en dernier.
- Les outils de composition (scripts Playwright) restent dans le dossier temporaire.

## Mise à jour complète (2026-12-04)
- Toutes les planches (personne, école, entreprise, pages publiques, admin) sont **recopiées des vrais écrans** : chaque planche a son compte, son adresse et, au besoin, l'action qui ouvre sa fenêtre ; les planches de l'Emploi, de l'entreprise et de l'admin, dessinées avant le code, et les pages publiques, qui étaient des images, sont devenues du HTML des écrans réels.
- Un élément fixé en bas de l'écran (barre d'action, bulle d'aide) est posé **en bas de la planche** ; les autres éléments fixes, à leur place à l'écran.
- Les états difficiles à atteindre (profil en attente, refusé, sans profil) s'obtiennent en modifiant la copie des données du navigateur de test, jamais l'application ; « Une erreur est survenue » part de la page 404 (même composant) avec les textes et la pastille de l'erreur.
- Nouvelles planches : Emploi d'une école (offres, offre sans « Postuler ») et « Mes favoris » de l'école. Retirées : « Profil recherché » d'une offre (une seule page désormais), Compte, Legal, et les morceaux en double (pied de page seul, barre du haut d'une école seule) pour tenir dans les 512 fichiers.

## Mise à jour du 2026-12-07
- Toutes les planches recopiées de nouveau des vrais écrans (version 253 du canevas) : listes avec la pilule « Centres linguistiques », offres d'emploi en lignes et « Mon espace emploi », « Date limite », inscription avec le type d'établissement en liste.
- Nouvelles planches : centres linguistiques (liste, fiche du CLG : Aperçu, Cours, Avis ; un cours de langue), offre d'apprentissage, « Publier une offre » en apprentissage. Les planches « Autres » montrent l'Académie Informatique de Bafoussam ; celles de l'espace du CLG s'intitulent « Centre linguistique : … ».
- Retirées pour tenir dans les 512 fichiers : les onglets en double d'un même gabarit (Informations, Avis, Galerie d'« Autres », Galerie du CFP ; Programme, Admission, Débouchés de la formation « Autres »).

## Incohérences
Une incohérence entre deux planches se **corrige** (la version la plus fréquente ou celle du composant partagé) et se **signale** dans la réponse (décision du 2026-11-27).

## Canevas de la Consultation : mise à jour du 2026-12-08
- Toutes les planches de l'application recopiées des vrais écrans (version 23) : inscription en 5 étapes, connexion, accueil, menu du compte (Mes candidatures, Mes favoris, Notifications, Aide), notifications ; admin (« À traiter », liste, fiche : Informations, Documents, **Candidatures**, refus) ; École, offres avec « Mon espace emploi », offre, « Postuler », Mes candidatures, la candidature chez l'entreprise, **« Mes favoris »** du consultant.
- Les planches des **publications** (page 3) ont été faites avant l'application ; elles sont dans l'application depuis le 2026-12-08.

## Canevas de la Consultation : lot 7 (2026-12-10)
- Les écrans des images du client qui manquaient (version 63) : étapes 2 et 4 de « Ajouter une expertise », « Ajouter une expérience », « Ajouter un document », « Créer un pack » ; étape 3 « Documents » d'une demande ; « Pièces jointes » d'une proposition ; ajustements d'un livrable, rendez-vous planifié dans une mission, fin de mission (marquer terminée, confirmer, évaluer) ; « Répondre » à un avis ; devis comparatif ; notifications « Consultations » ; admin : fiche du consultant › Services, Statistiques › Consultation.
- Recopiées parce qu'elles changeaient : la fiche du consultant dans l'admin (onglet Services), revenus, tableau de bord, clients, missions et paiements de l'admin, « Comparer ».
- Non dessinés, par décision : cadrage, convention, signature et versions ; brouillons de services ; assistant IA ; collections de favoris.

## Canevas de la Consultation : pages 4 à 7 recopiées de l'application (2026-12-10)
- Les planches des pages 4 à 7 et de l'admin « Consultations » (page 9), faites avant l'application, sont **recopiées des vrais écrans** (version 77, 136 planches) : liste (disponibilité, cœur, « Demander une consultation »), page publique, espace du consultant, Réserver, Demander, Mes consultations, agenda, salle, admin.
- Nouvelles planches : filtre « Disponible cette semaine », reçu d'un paiement, payer un rendez-vous accepté (une entreprise), « Rembourser » dans l'admin.
- Restent dessinées sans application (lots suivants) : « Comparer », devis comparatif, Paramètres du consultant, la mission (page 8), clients, revenus, réputation et statistiques (page 9).
- Outils (dossier temporaire `canevas34/`) : `gen/capturer.cjs` (comptes et actions, port 5199), `gen/ranger.py` (rangées, titres, nouvelles planches), envoi par lots de 38, `canvas.json` en dernier.

## Canevas de la Consultation : pages 4 à 9 recopiées de l'application (2026-12-11)
- Toutes les planches des pages 4 à 9 sont **recopiées des vrais écrans** (version 87, 338 planches) : la mission (page 8), clients, revenus, réputation, statistiques, notifications et admin (page 9), « Comparer » et le devis comparatif (page 4), le devis côté consultant (page 6) ; les autres planches des pages 4 à 7 aussi, parce que le menu de l'espace du consultant a changé.
- Nouvelles planches : « Mes consultations › Missions » du client, les missions du consultant, Paramètres du consultant (Sécurité, Notifications, Encaissement, Préférences : un onglet par planche).
- Plus rien n'est dessiné sans application dans la Consultation.
- Outils (dossier temporaire `cc8/`) : `gen/capturer.cjs` (celui de `canevas34/` et `ajouts.cjs`), `gen/ranger.py`, envoi par lots de 38, `canvas.json` en dernier.
