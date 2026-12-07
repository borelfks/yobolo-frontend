# Le canevas YIBOLO

Le canevas (https://claude.ai/artifact/NjiiJZFXZ9LH5jKMFLJU7a) est la **référence visuelle** de chaque écran, à 1440 px et à 390 px. Ses sources de travail sont dans le dossier temporaire `canvas/`, **jamais dans le projet**.

## Deux canevas
- **Canevas YIBOLO** (ci-dessus) : École, Emploi, comptes, pages publiques, admin.
- **Canevas de la Consultation** (https://claude.ai/artifact/2UEfewUTViBNUYDFa5cDRk, depuis le 2026-12-07) : tout l'univers Consultation, en commençant par l'inscription du consultant. Sources de travail : dossier temporaire `canevas-consultation/` (`gen/capturer.cjs`).

## Jusqu'à nouvel ordre : le canevas d'abord (décision du 2026-12-07)
Le porteur du projet : « à partir de maintenant c'est le canevas jusqu'à nouvel ordre ». On travaille **dans le canevas de la Consultation** : chaque demande se fait d'abord en planches ; l'application ne change que lorsqu'il le redemande. Les planches restent faites avec les composants et le style des vrais écrans (une planche d'un écran qui existe est copiée de l'application). L'ordre ci-dessous reprend quand il le dit.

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
