# Produit

## Ce qu'est YIBOLO
- La plateforme de **formation, d'expertise et d'emploi en Afrique centrale** (Cameroun d'abord). Devise : **Apprendre · Former · Consulter · Travailler**.
- Quatre univers : **École**, **Consultation**, **Métiers**, **Emploi**.
- Nom de la marque : **YIBOLO**, en capitales dans les textes (« Assistance YIBOLO », « Rechercher sur YIBOLO », « validation par YIBOLO »).

## Ce dépôt : le front
- **Fausses données aujourd'hui, API de yibolo-backend plus tard** (par Orval et TanStack Query). Rien n'est écrit dans le code (voir [donnees-et-backend.md](donnees-et-backend.md)).
- But : montrer au client **sa maquette qui fonctionne**. Chaque écran est **identique à sa capture** (voir [design.md](design.md)).

## Périmètre (décision du 2026-11-17)
- **Réalisé : l'univers École.**
  - **IPES, CFP, Autres** : même gabarit (page École, liste avec filtres, fiche en 5 onglets, formation). Le type vient de l'adresse (`/ecoles/ipes|cfp|autres`) et de `modules/ecole/etablissements/schoolTypes.ts` (chiffres dans la table `typesEcole`).
  - **Auto-écoles** : liste (même gabarit, filtres Permis et Ville, tuiles « Les permis »), fiche en 6 onglets, page d'un permis en 5 onglets.
  - **Espace professionnel** : **un seul**, partagé par les IPES, CFP et Autres (`/pro/ecole`). Le compte choisit l'établissement (`useMonEcole`).
- **Masqué** (décision du 2026-11-25, code gardé sans adresse, à refaire d'après le canevas s'il revient) : préinscription à une formation, inscription en auto-école et sa modification, Mon espace et ses dossiers.
- **Emploi, commencé** (2026-12-02) : l'espace **entreprise** (inscription validée par l'admin, offres d'emploi, candidatures). Pas encore : postuler côté personne, pages publiques des offres.
- **Pas réalisé : Consultation** (et Métiers) : page « bientôt disponible » (`HorsPerimetre`). Ne pas les commencer sans accord.

## Deux espaces totalement différents (principe de la maquette)
- **Espace professionnel** : l'établissement renseigne et actualise ses informations.
- **Espace public** : visiteurs, étudiants, candidats et parents cherchent des établissements et des formations.
- Une modification faite dans l'espace pro est **répercutée sur la fiche publique**, éventuellement **après validation par YIBOLO** (informations sensibles ou réglementaires). Dans la démo, les deux espaces ne sont pas reliés : on affiche le message, rien ne change sur la fiche.

## Confiance
- Badge **« Établissement vérifié »** (vert) pour les établissements, **« Agréée »** pour les auto-écoles.
- Les avis sont publiés **après vérification par YIBOLO**.
- Chiffres et notes affichés = **calculés à partir de la base** (décision du 2026-11-25) : moyenne des vrais avis, nombre réel de formations et d'établissements. Sans avis : « Pas encore d'avis ».

## Argent
- Montants en **FCFA**, entiers, écrits avec `fcfa()` : « 450 000 FCFA ».
- **Plus aucune mention des frais de formation** des établissements (décision du 2026-11-27). Seuls les tarifs des auto-écoles (prix des permis) sont **affichés**, jamais payés dans l'application ; **chaque auto-école a son prix par permis** (`tarifs` de la ligne de l'auto-école, décision du 2026-12-01 ; avant : un seul prix par permis).
