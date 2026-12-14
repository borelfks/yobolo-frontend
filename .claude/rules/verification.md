# Vérifier avant de dire « c'est fait »

## Toujours
1. `npm run typecheck` : **0 erreur**.
2. `npm run lint` (oxlint) : pas de nouvel avertissement.
3. `npm run i18n:check` : mêmes clés en français et en anglais.
4. `npm run build` : réussi, **et le build s’ouvre** : `npx vite preview --port 5299`, la page de connexion s’affiche sans erreur dans la console (un build qui « réussit » peut planter dans le navigateur, voir [pieges-connus.md](pieges-connus.md)).

## Selon le changement
5. **Dans le navigateur** : `npm run dev`, puis **http://localhost:5199** (jamais 5173 ni 5180, pris par d'autres projets), avec un script Playwright (Chrome) ou à la main :
   - à **1440 px** (largeur de la maquette) et à **390 px** (aucun défilement horizontal) ;
   - en **français** et en **anglais** ;
   - avec les bons comptes (Utilisateur, École – IPES, CFP, Autre).
6. **Changement visible** : capture de l'écran **à côté de sa planche du canevas** (ordinateur et téléphone). Textes identiques à la planche ; incohérences corrigées et signalées.
7. **Changement censé être invisible** (rangement, jetons, traduction, découpage d'une page) : captures **avant** puis **après** des mêmes pages (1440 et 390 px, comptes visiteur, personne, école), comparées au pixel et au texte. Aucun écart accepté, sauf une animation (graphique) qu'on vérifie à l'œil.
8. **Parcours** : rejouer le parcours de bout en bout en naviguant **dans l'app** : création de compte (personne, école), connexion et déconnexion, avis (donner, Utile, Partager, Signaler, réponse de l'école), favoris, listes (filtres, tri, pages), espace pro (profil, formation, contenus, FAQ, paramètres, invitation).
9. **Liens** : aucun lien mort, aucune erreur dans la console, chaque onglet a sa propre adresse et s'ouvre directement.
10. **Formulaires** : envoi à vide (messages attendus), envoi valide.
11. **Tour des pages** : toutes les pages (visiteur, personne, école), à 1440 et 390 px : aucune erreur dans la console, aucun défilement horizontal (`scrollWidth` ≤ largeur).
12. **Accessibilité** : audit **axe-core** (installé dans le dossier temporaire, pas dans le projet) sur les pages touchées : aucun défaut. Voir [accessibilite.md](accessibilite.md).
13. **Poids** : après l'ajout d'une bibliothèque, taille des fichiers de `dist/assets` (voir [performances.md](performances.md)).
14. **Site et admin** : un bloc partagé modifié se vérifie sur les pages du site **et** de l'admin qui l'utilisent ; une décision de l'admin (masquer, suspendre) se vérifie sur le site (voir [front-et-admin.md](front-et-admin.md)).

## Les parcours à rejouer, par compte (« teste tout », 2026-12-03)
Scripts Playwright dans le dossier temporaire (jamais dans le projet), une connexion par compte, aux deux largeurs. Pour un changement qui touche plusieurs comptes, **rejouer tous ceux concernés**, et vérifier que ce que fait l'un se voit chez l'autre.

| Compte | Parcours |
|---|---|
| Visiteur | landing → une carte → connexion → retour à la page demandée ; Aide et contact (formulaire) ; bulle d'aide ; inscription d'une personne puis « Créer un espace » (école, entreprise, consultant) ; mot de passe oublié |
| Personne (`jean.dupont@exemple.cm`) | accueil (J'aime, commenter, enregistrer, signaler) ; École (recherche, listes, filtres, fiches, formation, auto-école, permis) ; avis (donner, Utile, Partager, Signaler) ; favoris (ajouter, retirer, filtres) ; Emploi (liste, fiche, Postuler avec CV, profil professionnel, Mes candidatures, retirer) ; profil, paramètres, notifications |
| École (`contact@ipc.cm`, `contact@cfp-btp.cm`, `contact@langues.cm` : centre linguistique, « Créer un cours ») | espace pro (profil et ses 4 onglets, formation créée puis vue sur la fiche, contenus, FAQ, statistiques, paramètres, invitation) ; aperçu de la page publique et « Répondre » à un avis ; Emploi en lecture (pas de Postuler), favori d'une offre dans « Mes favoris » de l'espace pro, puis navigation ailleurs |
| Auto-école (`contact@conduiteplus.cm`) | Permis & tarifs, Planning (session ajoutée puis vue sur la fiche), profil, statistiques, aperçu |
| Consultant vérifié (`alain.tchana@exemple.cm`) | « Devenir consultant » avec un autre compte (envoi à vide, retour qui garde la saisie, pièce expirée refusée) ; « Mes espaces » (espace personnel ↔ espace consultant) ; accueil (titre sous le nom) ; École (fiche, avis) ; Emploi (offres, « Mon espace emploi », Postuler sans profil professionnel, Mes candidatures) ; favoris ; notifications ; `/profil-professionnel` mène aux offres |
| Consultant en attente (`h.ndjock@exemple.cm`) | postule sans « Profil vérifié » ; l'admin le valide : le badge apparaît chez l'entreprise ; il entre dans « Experts » ; suspendu : connexion refusée, il disparaît du site |
| Entreprise validée (`contact@scd.cm`) | publier, modifier, dupliquer, fermer une offre ; candidatures (retenir, refuser avec motif, annuler) ; talents (recherche, fiche, avis) ; statistiques ; paramètres |
| Entreprise en attente (`contact@agrisud.cm`) | bandeau, publication impossible, coordonnées des talents cachées |
| Admin (`m.atangana@yibolo.cm`) | valider une entreprise, un profil professionnel et un consultant (effet chez eux ; fiche du consultant : Informations, Documents, Publications, Candidatures, Historique), masquer un contenu (disparaît du site), suspendre un compte (connexion refusée), traiter un signalement et une demande d'assistance, référentiels, équipe |

- **Tour complet** : toutes les adresses de chaque compte (environ 300 pages du site et 130 de l'admin), aux deux largeurs : aucune erreur dans la console, aucune page vide, aucun « Page introuvable » ou « Accès refusé » inattendu, aucun défilement horizontal ; les renvois (gardes) sont notés et vérifiés.
- **Formulaires de modification** : boutons gris au départ, bleus après un changement, gris après l'enregistrement ; quitter sans enregistrer ouvre la fenêtre ; après l'enregistrement, on part sans fenêtre.
- **Navigation** : depuis chaque page touchée, cliquer vers une autre page du menu et vérifier qu'on y arrive (le défaut « je ne peux plus cliquer ailleurs » du 2026-12-04).
- Un test qui échoue seulement quand d'autres tournent en même temps : le relancer seul avant de conclure (voir [pieges-connus.md](pieges-connus.md)).

## Après
- Supprimer les fichiers temporaires (captures, scripts, extraits de la maquette). Ils vont dans le dossier temporaire, **jamais dans le projet**.
- Dire ce qui a été vérifié, et comment. Si un test échoue, le dire avec le résultat.

Les outils de développement de TanStack (Router, Query) sont retirés des deux projets (décision du 2026-11-30) : ne pas les remettre.
