# Le canevas YIBOLO

Le canevas (https://claude.ai/artifact/NjiiJZFXZ9LH5jKMFLJU7a) est la **référence visuelle** de chaque écran, à 1440 px et à 390 px. Ses sources de travail sont dans le dossier temporaire `canvas/`, **jamais dans le projet**.

## Ordre de travail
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
- Le canevas tient **512 fichiers** au plus : retirer d'abord les anciennes planches, dans le premier envoi.
- Publier **par lots** d'une vingtaine de planches (un lot de 65 a échoué).
- Les outils de composition (scripts Playwright) restent dans le dossier temporaire.

## Incohérences
Une incohérence entre deux planches se **corrige** (la version la plus fréquente ou celle du composant partagé) et se **signale** dans la réponse (décision du 2026-11-27).
