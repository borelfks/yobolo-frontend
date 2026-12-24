# Pièges déjà rencontrés (et comment les éviter)

Chaque ligne est un défaut qui a vraiment eu lieu sur ce projet. Le relire avant de toucher aux mêmes endroits.

## React, routeur, formulaires
| Piège | Ce qui s'est passé | La règle |
|---|---|---|
| React Compiler + react-hook-form | `form.formState.errors` lu sur l'objet entier : les erreurs ne s'affichaient pas (2026-11-24) | toujours **déstructurer** `useForm` à l'appel |
| `<Navigate>` selon l'adresse courante | la page « Mes favoris » d'une école (retirée le 2026-12-14) renvoyait vers `/pro/ecole/favoris` dès que l'adresse changeait : **plus aucun clic ne quittait la page** (2026-12-04) | un renvoi se fait **une fois**, dans la route d'origine ; une page servie à deux adresses = deux composants (`Favoris` et `FavorisEspacePro`) ; jamais de `Navigate` qui compare `pathname` dans un composant qui reste monté |
| `Navigate href` | erreur de type | `Navigate to={…}` |
| Quitter sans enregistrer | la fenêtre s'ouvrait juste après un enregistrement réussi | après l'enregistrement, `navigate({ …, ignoreBlocker: true })` |
| « Voir » dans une liste de l'admin | l'onglet de la liste restait dans l'adresse : « Page introuvable » au premier clic (2026-12-02) | construire l'adresse de la fiche avec `ROUTES`, sans reprendre l'adresse courante |
| Build de production qui plante sur **toutes** les pages : « Cannot read properties of null (reading 'useMemoCache') » | sous Windows, le terminal de VS Code ouvre le dossier en « c:\… » : les fichiers importés par « @/ » avaient un autre chemin que les autres, React était compté deux fois et le React Compiler lisait la mauvaise copie (2026-12-04 ; invisible avec `npm run dev` et sous Linux) | l'alias « @ » de `vite.config.ts` passe par `realpathSync.native` ; après un changement de la configuration de Vite, **ouvrir le build** (`npx vite preview`) et pas seulement `npm run dev` |
| Bibliothèque importée par une page chargée à la demande | « Invalid hook call » en développement | l'ajouter à `optimizeDeps.include` (`vite.config.ts`) |
| zod dans une route | le premier fichier pesait 76 Ko de plus (admin, 2026-11-28) | pas de zod ni de recharts dans une route ou un cadre |
| Composant dans `main.tsx` ou à côté de constantes | oxlint `only-export-components`, rafraîchissement à chaud cassé | un fichier de composant n'exporte que des composants (`FavorisDuCompte` dans `src/app/`) |
| Nouvelle taille de texte | tailwind-merge effaçait la couleur du texte | déclarer la taille aussi dans `src/shared/utils/cn.ts` |
| Bouton principal désactivé | il restait bleu pâli, on croyait pouvoir cliquer | gris (`disabled:not-aria-busy:` dans `variants.ts`), sauf pendant `loading` |
| Formulaire sans « Quitter sans enregistrer ? » | « Créer une formation » (et « Créer un cours ») et « Inviter un utilisateur » laissaient partir sans fenêtre (2026-12-05) | tout `PiedFormulaire` reçoit `modifie` (et `garderSur` pour ses onglets) ; toute navigation après l'enregistrement passe `ignoreBlocker` |
| Formations de départ sans date limite | 22 formations sur 31 : les modifier bloquait l'enregistrement (« Indiquez la date limite », 2026-12-05) | une donnée de départ remplit **tous** les champs obligatoires de son formulaire |
| Page ouverte pendant un changement de code | « Impossible de charger ces informations » chez le porteur du projet après un changement de l'ordre des hooks (2026-12-08) : le rafraîchissement à chaud garde l'ancien état | lui demander de **recharger la page** (F5) avant de chercher un défaut ; reproduire dans un navigateur neuf |
| Mention fixée à l'envoi | « Profil vérifié » d'un consultant enregistré quand il postulait : validé ensuite, il ne l'avait jamais (2026-12-08) | ce qui dépend d'une vérification se calcule à la lecture (`useCandidatureVerifiee`) |
| Navigation juste après une écriture | « Créer mon espace » menait à `/pro/entreprise`, mais la garde lisait encore l'ancien espace actif et renvoyait à `/accueil` (2026-12-14) : la base se relit un instant après `data.update` (TanStack Query) | naviguer quand la session a pris la nouvelle valeur (un `useEffect` qui attend `account.id`), jamais juste après l'`await` |
| Garde encore affichée pendant un départ | « Se déconnecter » depuis un espace figeait la page (la garde relançait `/connexion?retour=/connexion…`) ; « Annuler » ramenait à `/notifications`, puis la garde renvoyait à `/accueil` (2026-12-14) : l'adresse change avant que la garde disparaisse | une garde n'agit que sur les adresses de son espace (`racineEspace`, `GardeEspace`) ; `GardeConnexion` : `enRoute` |
| Pied de formulaire collé | il était une carte avec ombre, « trop visible » | `sticky -bottom-px` + `useColleEnBas` (IntersectionObserver) : bande blanche et filet seulement quand il flotte |

## Traduction
| Piège | La règle |
|---|---|
| Clé ajoutée dans le mauvais namespace (les libellés de `navConfig.ts` sont dans **`layout`**, pas `common`) | regarder le type de la clé (`ParseKeys<'layout'>`) avant d'ajouter un texte |
| Clé seulement en français | l'anglais retombe en silence sur le français : `npm run i18n:check` |
| Comportement changé, ancien texte resté | ex. « CV envoyé avec chaque candidature » alors qu'il ne l'est plus (corrigé le 2026-12-04) : après un changement de comportement, **chercher les textes qui le décrivent** (fr et en, aide, encadrés, règles) |

## Données
| Piège | La règle |
|---|---|
| Un fichier JSON de `fausses-donnees/` reformaté en entier (diff illisible) | modifier par un script qui garde la forme du fichier (`etablissements.json` est compact : `separators=(',', ':')`) ; sinon `git checkout` et recommencer |
| Données de départ changées mais copies des testeurs anciennes | augmenter `VERSION_DONNEES` (`sources/fauxSource.ts`) |
| Compte d'un testeur perdu après un changement des données de départ (2026-12-24 : « je crée mon compte… je ne parviens plus à me connecter ») : la copie était refaite à zéro | la copie garde maintenant ses ajouts (`depart`, `avecLesAjouts`) ; un champ qui change de forme s'adapte aussi dans les lignes gardées |
| Deux onglets du même navigateur désaccordés (2026-12-01) | chaque enregistrement prévient les autres onglets (`BroadcastChannel`) ; ne pas garder de copie des données hors de la source |
| Favoris partagés entre deux comptes du même navigateur | favoris rattachés au compte (`compteId`, ligne `<compte>:<élément>`, 2026-12-04) ; tout ce qui appartient à quelqu'un porte son `compteId` |
| Dates figées dans les données : « il y a 3 jours » devenait faux le lendemain | dates relatives « J-3 10:15 », converties à la copie |
| Une auto-école comptée deux fois ou oubliée | elle est dans `etablissements` ; `useEtablissements` l'exclut, `useAutoEcoles` la lit |
| Testeurs qui ne voient pas les actions des autres | les données sont **par navigateur** : une fenêtre privée ou une autre machine a sa propre copie ; pour partager, il faut déployer et, plus tard, yibolo-backend |

## Images et médias
| Piège | La règle |
|---|---|
| Photos découpées de la maquette avec un crayon, « 1920 × 600 px » ou des flèches de carrousel | regarder chaque image avant de l'utiliser ; recadrer ou remplacer |
| « Vidéos » de démonstration qui étaient des enregistrements d'écran d'une autre application | pas de vidéo de démonstration dans les données |
| Photos d'internet avec filigrane (Rawpixel), marque, personnalité connue, personnes blanches | Openverse CC0 / domaine public, `excluded_source=rawpixel` ; **personnes africaines** ou sans personne ; vérifier chaque photo à l'œil |
| Vrai logo d'une organisation | jamais : logo original (sigle + icône Lucide) |
| Icônes des réseaux sociaux absentes de lucide | `LogoMarque` (`shared/blocs/LogoMarque.tsx`) : tracés repris de yibolo-client, couleurs en jetons `--color-reseau-*` et `--color-marque-*` posées sur le tracé (une couleur de texte du parent ne les change pas) |

## Carte (Google Maps intégré)
- Google ne trouve pas une adresse détaillée (« immeuble …, 3e étage ») : la carte montre le **quartier** et la ville, ou le point exact enregistré (`position`).
- Un lien court `maps.app.goo.gl` ne contient pas la position : demander le lien complet ou les coordonnées. Déplacer la carte de Google ne peut rien enregistrer.

## Outils et poste de travail (Windows)
- PowerShell 5.1 : pas de `&&` ; pour un script sur plusieurs lignes, utiliser l'outil Bash ou un fichier.
- Un script Python dans un « heredoc » avec des guillemets casse : l'écrire dans un fichier du dossier temporaire.
- Python affiche les accents de travers : `python -X utf8`.
- Port **5199** (5173 et 5180 sont pris).
- Tests Playwright qui échouent seulement quand plusieurs tournent en même temps : les relancer **seuls** avant de conclure à un défaut.
- `git push` refusé quand le porteur ne l'a pas demandé : ne pousser que sur « push ».
