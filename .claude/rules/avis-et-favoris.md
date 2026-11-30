# Avis et favoris

## Avis
1. On donne un avis sur un **établissement** ou une **auto-école** depuis l'onglet **Avis** de sa fiche : « Donner mon avis » ouvre une **fenêtre** (`ModaleAvis`, `modules/ecole/avis/components/`), plus une page (décision du 2026-11-25).
2. Le formulaire :
   - **note globale** obligatoire, 1 à 5 étoiles (Décevant, Moyen, Bien, Très bien, Excellent) ;
   - notes par **critère**, facultatives (5 critères pour une auto-école, 5 pour un établissement) ;
   - **commentaire** d'au moins 10 caractères ;
   - case « Je confirme avoir suivi une formation dans cet établissement / cette auto-école », obligatoire.
3. « Publier mon avis » : l'avis est enregistré dans la base et s'affiche en tête des avis (« À l'instant »). Message : « Merci ! Votre avis sera publié après vérification par YIBOLO. », retour à l'onglet Avis.
4. Affichage : les blocs de `modules/ecole/avis/components/BlocsAvis.tsx` (`Etoiles`, `ResumeAvis` : note globale, répartition et « Donner mon avis », `EnteteListeAvis`, `ArticleAvis`, `ActionAvis`, `ReponseAvis`, `AucunAvis`) ; sur les vignettes, `NoteCourte` (« ★ 4,5 (4 avis) » ou « Pas encore d'avis »). La note, le nombre d'avis et la répartition des étoiles sont **calculés** à partir des avis de la fiche (`useAvisEtablissement`, `useRepartitionEtablissement`, `useAvisAutoEcole`, `useRepartitionAutoEcole`) ; les notes par critère sont enregistrées avec l'avis mais la fiche ne les affiche plus (canevas). Les avis de départ sont rattachés à l'IPC et à Conduite Plus.
5. Fiche établissement : pas de filtre par profil (Étudiants, Anciens étudiants, Entreprises retirés le 2026-11-30), tri « Les plus récents » / « Les mieux notés » / « Les plus utiles ». Fiche auto-école : tri « Les plus récents » / « Les mieux notés ».
6. **Réponse aux avis** : l'établissement connecté voit « Répondre » sous chaque avis de sa fiche publique (onglet Avis) ; la réponse est enregistrée sur l'avis (`reponse`) et affichée à tous, modifiable ou retirable. « Répondre aux avis » du tableau de bord y mène. Fiche établissement : plus de « Avis utile » ni de rôle à côté du nom (2026-11-30). Avis d'auto-école : Utile (compté dans la base) · Partager (lien copié) · Signaler (motif, table `signalementsAvis`), sous chaque avis comme sur le canevas. Tri, « Voir plus » réels.
   **Aperçu de sa propre page** (« Voir ma page publique », décision du 2026-11-30) : l'établissement voit sa fiche et ses formations comme les visiteurs, avec un bandeau « Aperçu de votre page publique » et un lien « Retour à mon espace ». Pas de Contacter, favori, Partager, Appeler / WhatsApp, « Donner mon avis », « Avis utile », « Voir sur la carte », « Télécharger », ni « Autres IPES / CFP / Autres » ; le fil d'Ariane ne mène plus aux annuaires. Il ne voit que ce qui est à lui et navigue dans sa fiche (onglets, ses formations, galerie) et garde « Répondre » sous les avis (`BandeauApercu`, `apercu = account.ecoleId === e.id`).

## Favoris
1. Ce qu'on peut garder (`FavoriteKind`) : une **formation**, un **établissement**, une **auto-école**, un **permis**.
2. Ajouter / retirer : le cœur des vignettes (`CoeurFavori`) ou « Ajouter aux favoris » des fiches (`BoutonFavori`, `modules/ecole/etablissements/components/Bases.tsx`), y compris pour une auto-école et un permis ; le dossier est choisi selon le genre (plus de fenêtre `FavoriteModal`).
3. Dossiers : **Mes formations**, **Mes établissements**, **À comparer**.
4. Messages : « Ajouté à vos favoris » (avec le dossier), « Retiré de vos favoris », « Tous vos favoris ont été supprimés ».
5. Page **Mes favoris** (`/favoris`) : filtres Tous les favoris · Formations · Établissements, avec leur nombre ; retirer un favori ; tout supprimer.
6. Logique : `useFavorites()` (`src/shared/hooks/useFavorites.tsx`), enregistrée dans la table `favoris` de la base. Un permis a pour identifiant `<auto-école>:<code>` et va dans « Mes formations ». Favoris de départ : 2 formations de l'IPC et l'IPC (vignettes de la maquette).
7. Le cœur et « Ajouter aux favoris » sont sur des pages réservées aux comptes connectés (décision du 2026-11-30) ; la page « Mes favoris » est réservée à la personne physique (une école est renvoyée à l'accueil).
