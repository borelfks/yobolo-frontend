# Ergonomie : les comportements communs

Les façons de faire décidées avec le porteur du projet, valables **sur tous les écrans** (site, espace pro, espace entreprise, compte de la personne, admin). Les composants cités sont décrits dans [composants.md](composants.md).

## Formulaires
1. **Boutons collés en bas de l'écran** (`PiedFormulaire`, comme le `FormFooter` d'Autopia, 2026-12-04) : pendant que le formulaire défile, ses boutons restent visibles en bas ; à la fin du formulaire, ils reprennent leur place.
   - **Discret** : pas de carte ni d'ombre. Quand il flotte, une bande blanche légère et un filet en haut (`useColleEnBas`) ; à sa place, rien que les boutons.
   - Boutons à droite sur ordinateur, **pleine largeur** sur téléphone. Un message à gauche avec `debut`.
   - La bulle d'aide remonte au-dessus de lui.
2. **« Mon profil » d'une personne se lit d'abord** (2026-12-28) : il s'ouvre **en lecture** (`ListeLecture`) ; **« Modifier »** (icône du crayon) ouvre les champs, **« Annuler »** ou **« Enregistrer »** y ramène ; la photo s'enregistre tout de suite. **Seulement pour la personne** (« pas pour les autres ») : les profils de l'école, de l'entreprise et du consultant restent des formulaires.
2 bis. **« Enregistrer » gris tant que rien n'a changé** (formulaires de **modification**, 2026-12-04) : la saisie est comparée à ce qui est enregistré (`aChange`, `src/shared/utils/modifications.ts`) ; les boutons sont gris au départ, **bleus dès qu'une information change** (y compris un ajout dans une liste, une compétence, un fichier), gris de nouveau après l'enregistrement ou en revenant à la valeur d'origine. « Annuler » revient à ce qui est enregistré.
   - Un formulaire de **création** (nouvelle formation, nouvelle offre) garde son bouton actif.
   - Le bouton principal désactivé est **gris** (pas bleu pâli), sauf pendant un enregistrement (`loading`).
3. **Quitter sans enregistrer demande confirmation** (2026-12-04) : changer d'onglet ou de page, ou fermer l'onglet du navigateur, avec des modifications en attente ouvre « Quitter sans enregistrer ? » (Rester sur la page · Quitter sans enregistrer). `PiedFormulaire modifie` + `useBlocker` du routeur.
   - `garderSur` : les onglets d'un même formulaire (profil de l'école) se traversent sans fenêtre, la saisie est gardée.
   - Une navigation faite **après** l'enregistrement passe `ignoreBlocker`.
   - Les ajouts d'une sous-liste (diplôme, expérience, langue, CV) restent **en attente** jusqu'à « Enregistrer » ; ils ne sont jamais enregistrés à moitié.
4. **Champs à choix multiples partout où il y a un domaine** (voir [domaines-et-referentiels.md](domaines-et-referentiels.md)) : `ListeMultiple` ; valeurs libres (métiers, spécialités, compétences) : `ListeEtiquettes` (Entrée ou sortie du champ pour ajouter, croix pour retirer).
5. **Espaces en trop** (demande du 2026-12-28) : en quittant un champ de texte ou une zone de texte, les espaces du début et de la fin sont retirés et les espaces doubles n'en font plus qu'un (une zone de texte garde ses retours à la ligne) ; fait une fois dans les briques `Input` et `Textarea` (`shared/utils/espaces.ts`), jamais pour un mot de passe, une date, un nombre ou un fichier.
6. **Listes au lieu de saisies libres** quand la valeur est connue : année de création (de l'année en cours à 1950), fonction du responsable, titre d'un album de la galerie, autorité d'un accord. Le **quartier** reste un champ libre.
6. Un formulaire long se **découpe en onglets** (profil de l'école, « Créer une formation », profil professionnel), peu nombreux ; une erreur dans un autre onglet l'ouvre.
7. Téléphone : `ChampTelephone`, case « +237 » qui ne s'ouvre pas, numéro mis en forme « +237 690 12 34 56 ».
8. Fenêtre de formulaire court : `Fenetre` (560 px). Sur téléphone, un formulaire important s'ouvre **en pleine page** (`pleinEcranMobile`, boutons collés en bas) : « Postuler ».
9. Un fichier joint s'affiche avec son nom, se revoit, se remplace ; formats et taille indiqués (« PDF, JPG ou PNG (max. 3 Mo) »).

## Téléphone (390 px)
1. **Jamais de défilement horizontal** de la page ; les rangées de puces défilent de côté dans leur bande.
2. **Barre d'action fixée en bas** sur une fiche où l'on agit (`BarreActionMobile`, comme la page « devis » d'Autopia, 2026-12-04) : l'action principale en pleine largeur et des boutons d'icône (cœur, Partager). Sur ordinateur, ces boutons sont dans la page et la barre est cachée. (La fiche d'une offre ne l'a plus depuis le 2026-12-24 : ses boutons sont dans le pied collé des formulaires, `PiedFormulaire`.)
3. Le menu d'un espace (pro, entreprise, consultant, admin) et celui de « Mon compte » s'ouvrent en **tiroir** (☰), qui se ferme après un choix ; jamais un menu qui défile de côté.
4. Les **onglets** restent soulignés comme sur ordinateur (ils passent à la ligne), jamais en pilules ; les pilules sont pour les filtres.
5. Les filtres d'une liste s'ouvrent dans un panneau plein écran.
6. Zones de toucher de 40 px au moins ; boutons d'icône `size-10` avec `aria-label`.
7. Les quatre univers (Accueil · École · Consultation · Emploi) sont **en haut**, bien visibles, aussi sur téléphone ; pas de barre en bas de l'écran (sauf la barre d'action d'une fiche).

## Listes et grandes quantités
1. **Une seule pagination** pour les listes qui grandissent : « 1 – 10 sur N » et « ‹ Précédent · 1 2 … N · Suivant › » (chiffres seuls sur téléphone). Les fils (publications) sont **lus par pages et se chargent seuls au défilement** : la base n'envoie que la page demandée (10), la suivante est demandée avant qu'on atteigne le bas ; pendant qu'elle arrive, une publication en squelette ; si elle n'arrive pas, « Réessayer » ; « 10 sur 16 publications » dessous ; pas de bouton (décisions du 2026-12-14, `usePagesDuFil`, `useSuiteAuDefilement`).
2. Filtres, tri, recherche et page **dans l'adresse** (`useParametresRecherche`) : une liste filtrée se partage et revient au retour arrière.
3. Liste vide ou recherche sans résultat : `EmptyState` avec une action (« Réinitialiser les filtres »).
4. Les vignettes d'une même liste ont **la même taille**, aussi sur téléphone.
5. Pas de prix sur les vignettes des listes ; les prix (permis des auto-écoles, services des consultants) sont dans les fiches. Exception voulue : « Mes favoris » d'un consultant ou d'une formation de consultant garde son prix (décision du 2026-12-10).
6. Les textes longs **passent à la ligne** et ne débordent jamais d'une carte (présentation, points forts, informations clés, noms longs).

## Notifications
1. Un **clic** sur une notification la marque lue et ouvre ce dont elle parle. Pas de bouton « Marquer comme lue » ni « Supprimer » par notification ; « Tout marquer comme lu » en haut.
2. Liste à la manière de Facebook : Toutes / Non lues, « Nouvelles » puis « Plus tôt ».
3. La cloche montre le nombre de non lues (pastille rouge) et mène à la page des notifications du compte (voir [assistance-et-notifications.md](assistance-et-notifications.md)).
4. Une notification n'arrive que pour un événement qui compte (pas pour une formation publiée par l'école elle-même).

## Menus et actions
1. « Signaler » se trouve dans le menu **⋯** (trois points) d'une publication, aussi dans son détail ; Utile · Signaler sous chaque avis. Après un signalement, seul le message « Signalement transmis. » : la publication reste comme avant (ni bandeau « Publication signalée », ni « Annuler le signalement », décision du 2026-12-14) ; l'équipe YIBOLO la reçoit dans Signalements › À traiter ; la signaler de nouveau dit « Vous aviez déjà signalé ce contenu. ».
2. Le menu du compte ne contient que des **lieux** (profil, favoris, espace, paramètres, aide, se déconnecter).
3. « Partager » : la feuille de partage du téléphone, sinon le lien copié (« Lien copié »).
4. Une confirmation (`AlertDialog`) avant une action qu'on ne peut pas défaire : supprimer, retirer, refuser, quitter sans enregistrer, **se déconnecter** (`ConfirmerDeconnexion`, 2026-12-28 ; « Publier une offre » d'une personne prévient de la déconnexion dans sa propre fenêtre).
5. Retour : sur une page sans menu, un « Retour » qui revient à la **page précédente** (pas à un lieu fixe) ; dans un espace, le menu suffit.

## Photos et vidéos
1. **Visionneuse plein écran** (façon Autopia) pour toute photo ou vidéo : fond sombre, « 3 / 12 » et la croix en haut, flèches rondes, bande de vignettes, clavier (`VisionneuseMedias`).
2. Galerie **en albums** (un par titre) : couverture, nom, nombre ; un album s'ouvre dans la visionneuse.
3. Une croix de fermeture toujours **visible** sur une photo (blanche, avec un fond).

## Messages
1. Messages éphémères de 3 s, en haut à droite sous la barre (en haut sur téléphone), 3 au plus ; texte court, traduit.
2. Le texte d'un message dit **quoi faire** (« Joignez : le CV. », « Le mot de passe compte au moins 8 caractères. »).
