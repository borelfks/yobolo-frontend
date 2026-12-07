# Collaboration avec le porteur du projet

## Le canevas d'abord
- La référence de chaque écran est **sa planche du canevas YIBOLO** (ordinateur et téléphone). La maquette Word complète ce que le canevas ne montre pas.
- Sources du canevas : dossier temporaire `canvas/` (`*.src.html`, `style-commun.css`, `project/canvas.json` pour la liste des planches). Les copies de travail restent **hors du projet**.
- Un écran refait doit être **identique à sa planche**. Une incohérence entre planches se corrige et se signale.

## Mode de travail
- **Depuis le 2026-11-27** : implémentation des maquettes, plan validé (phases 0 à 5), **tout faire sans s'arrêter** ; on enchaîne les lots, on vérifie chaque lot, on **commite seul** à chaque étape importante.
- **Depuis le 2026-12-02** : le porteur du projet donne les demandes une à une (admin dans le projet, Emploi, formulaires, domaines…). Chaque demande se fait **en entier** et se **répercute partout** (site, espace pro, espace entreprise, compte de la personne, admin), puis se vérifie sur tous les comptes concernés.
- **L'application d'abord, le canevas ensuite**, quand il a validé (voir [canevas.md](canevas.md)).
- On demande seulement si un choix ne peut vraiment pas se trancher avec le canevas, la maquette et les règles ; sinon on choisit l'option la plus cohérente et on le dit dans le compte rendu. Un choix de design qu'il a délégué (« tu es l'expert ») se **tranche**.
- Hors du périmètre (nouvelle fonctionnalité, nouvel univers) : **proposer d'abord**, attendre « vas-y ». « Dis-moi », « dis-moi juste », « réponds juste » = **répondre seulement**, sans toucher au code.
- Sa façon de parler et ce qu'il a déjà refusé : [attentes-du-porteur.md](attentes-du-porteur.md).

## Ce qu'on ne fait pas sans accord
- Brancher l'API de yibolo-backend (fausses données tant qu'il ne l'a pas demandé).
- Commencer **Métiers** ou des pages publiques d'entreprise ; avancer dans **Consultation** au-delà du lot demandé.
- Modifier la landing (gelée).
- Pousser (`git push`).

## Façon de répondre
- **En français**, avec « vous », **court**, phrases simples.
- Dire ce qui a été fait, ce qui a été vérifié et comment, ce qui n'a **pas** été fait et pourquoi, et les incohérences corrigées.
- Signaler un défaut trouvé en chemin, et le corriger s'il est petit et sûr (un texte devenu faux, un lien mort).
- À la fin d'un lot, dire **quels comptes** ont été testés et à quelles largeurs.

## Travail à plusieurs agents
- Ne modifier que les fichiers de sa tâche ; ne pas « réparer » le fichier d'un autre.
