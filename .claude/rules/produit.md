# Produit

## Ce qu'est YIBOLO
- La plateforme de **formation, d'expertise et d'emploi en Afrique centrale** (Cameroun d'abord). Devise : **Apprendre · Former · Consulter · Travailler**.
- Quatre univers : **École**, **Consultation**, **Métiers**, **Emploi**.
- Nom de la marque : **YIBOLO**, en capitales dans les textes (« Assistance YIBOLO », « Rechercher sur YIBOLO », « validation par YIBOLO »).

## Ce dépôt : le front
- **Fausses données aujourd'hui, API de yibolo-backend plus tard** (par Orval et TanStack Query). Rien n'est écrit dans le code (voir [donnees-et-backend.md](donnees-et-backend.md)).
- But : montrer au client **sa maquette qui fonctionne**. Chaque écran est **identique à sa capture** (voir [design.md](design.md)).

## Périmètre
- **Réalisé : l'univers École** (décision du 2026-11-17), voir [ecole-et-espace-pro.md](ecole-et-espace-pro.md).
  - **IPES, CFP, Centres linguistiques, Autres** : même gabarit (page École, liste avec filtres, fiche en 5 onglets, formation ; un centre linguistique publie des **cours de langue**, 2026-12-05). Le type vient de l'adresse (`/ecoles/ipes|cfp|centres-linguistiques|autres`) et de `modules/ecole/etablissements/schoolTypes.ts` (chiffres dans la table `typesEcole`).
  - **Auto-écoles** : liste (même gabarit, filtres Permis, Région, Ville, Quartier et « Affiner la recherche » (permis à cocher)), fiche en 5 onglets, page d'un permis en 5 onglets.
  - **Espace professionnel** : **un seul**, partagé par les IPES, CFP, Autres **et auto-écoles** (`/pro/ecole`, menu adapté au type). Le compte choisit l'établissement (`useMonEcole`).
- **Masqué** (décision du 2026-11-25, code gardé sans adresse, à refaire d'après le canevas s'il revient) : préinscription à une formation, inscription en auto-école et sa modification, Mon espace et ses dossiers.
- **Réalisé : l'univers Emploi** (2026-12-02 au 2026-12-04), voir [emploi.md](emploi.md) : espace **entreprise** (validée par l'admin, offres, candidatures, talents, statistiques, paramètres), **personne** (offres, Postuler, profil professionnel validé par l'admin, Mes candidatures), **école** (lit les offres, sans postuler) ; trois types d'offre (Emploi, Stage, Contrat d’apprentissage) et la page publique d'une entreprise (2026-12-15).
- **Réalisé : l'administration** (`/admin`, dans ce dépôt depuis le 2026-12-02), voir [administration.md](administration.md).
- **Commencé : Consultation** (2026-12-07, sur demande) : l'**inscription d'un consultant** (profil « Consultant » : une personne, justificatifs vérifiés par l'admin) et sa place dans l'**Emploi** (il lit les offres, postule sans profil professionnel, Mes candidatures, Mes favoris, 2026-12-08), voir [comptes-et-acces.md](comptes-et-acces.md). Les **publications réservées aux consultants vérifiés** (« Créer une publication » en pleine page, texte enrichi, images, vidéo, PDF, « Mes publications », 2026-12-08). Son espace, ses paramètres, sa page publique et le parcours des missions suivent, lot par lot (maquettes du client : `Pictures/yibolo 2`). « Consultation » reste « Bientôt » dans le menu jusque-là.
- **Pas réalisé : Métiers** : ne pas le commencer sans accord.

## Deux espaces totalement différents (principe de la maquette)
- **Espace professionnel** : l'établissement renseigne et actualise ses informations.
- **Espace public** : visiteurs, étudiants, candidats et parents cherchent des établissements et des formations.
- Une modification faite dans l'espace pro est **répercutée tout de suite sur la fiche publique** (pas de validation par YIBOLO, décision du 2026-11-27) ; l'équipe YIBOLO peut ensuite vérifier les accords, retirer le badge, masquer un contenu.
- Même principe pour l'Emploi : ce que l'entreprise publie est ce que la personne lit ; ce que la personne saisit dans son profil est ce que l'entreprise voit, une fois validé par YIBOLO.

## Confiance
- Badge **« Établissement vérifié »** (vert) pour les établissements, **« Agréée »** pour les auto-écoles.
- Les avis sont publiés **après vérification par YIBOLO** (message affiché) ; l'admin peut masquer un avis.
- **« ✓ Profil vérifié »** : profil professionnel validé par YIBOLO (Emploi) ; les **entreprises** sont validées par YIBOLO avant de publier.
- Chiffres et notes affichés = **calculés à partir de la base** (décision du 2026-11-25) : moyenne des vrais avis, nombre réel de formations et d'établissements. Sans avis : « Pas encore d'avis ».

## Argent
- Montants en **FCFA**, entiers, écrits avec `fcfa()` : « 450 000 FCFA ».
- **Plus aucune mention des frais de formation** des établissements (décision du 2026-11-27). Exception voulue : le **coût d'un apprentissage** publié par une entreprise (Emploi, demande du 2026-12-05) ; l'offre annonce depuis le 2026-12-29 qu'il se paie sur YIBOLO avant le démarrage du contrat (« Coût et paiement »), mais aucun paiement n'existe encore dans l'application. Seuls les tarifs des auto-écoles (prix des permis) sont **affichés**, jamais payés dans l'application ; **chaque auto-école a son prix par permis** (`tarifs` de la ligne de l'auto-école, décision du 2026-12-01 ; avant : un seul prix par permis).
