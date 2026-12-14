# Règles du projet YIBOLO (front-end)

Règles **obligatoires** pour toute personne (ou agent IA) qui travaille sur le dépôt. Elles valent aussi pour **l'administration**, qui est dans ce dépôt (`/admin`, voir [front-et-admin.md](front-et-admin.md)). Elles complètent le [cahier des charges](../../docs/SPECIFICATIONS.md), le [design](../../docs/DESIGN.md) et les [décisions](../../docs/DECISIONS.md). En cas de doute, la décision la plus récente de [DECISIONS.md](../../docs/DECISIONS.md) l'emporte, puis le **canevas YIBOLO**, puis la maquette Word du client, puis on demande.

| Fichier | Sujet |
|---|---|
| [collaboration.md](collaboration.md) | Demander avant de modifier, façon de répondre, la maquette comme source |
| [attentes-du-porteur.md](attentes-du-porteur.md) | **Ce qu'il demande, ce qu'il a refusé** : sens de « dis-moi », « vas-y », « répercute partout », « comme sur X » ; rien de faux, simple, cohérent |
| [canevas.md](canevas.md) | L'application d'abord, le canevas ensuite ; planches en HTML, une par onglet |
| [produit.md](produit.md) | Ce qu’est YIBOLO, périmètre (École, Emploi, administration), deux espaces |
| [vocabulaire-et-textes.md](vocabulaire-et-textes.md) | Mots de la maquette, ton, textes recopiés |
| [traduction.md](traduction.md) | Français / anglais : i18next, namespaces, glossaire |
| [navigation.md](navigation.md) | Menus, adresses (`ROUTES`), onglets dans l'adresse, fil d'Ariane |
| [design.md](design.md) | Identique à la maquette, couleurs, police, formes, mise en page |
| [composants.md](composants.md) | Quel composant utiliser pour quoi, et quand en créer un |
| [ergonomie.md](ergonomie.md) | Comportements communs : boutons collés en bas, « Enregistrer » gris puis bleu, quitter sans enregistrer, barre fixe sur téléphone, pagination, notifications |
| [formulaires.md](formulaires.md) | Étapes, validation (react-hook-form + zod), messages, champs |
| [dates-et-nombres.md](dates-et-nombres.md) | date-fns, formes de date, dates relatives, nombres et montants |
| [erreurs-et-etats.md](erreurs-et-etats.md) | Chargement, erreur, hors connexion, 404, messages |
| [images-et-medias.md](images-et-medias.md) | Photos de la maquette, logo, icônes |
| [accessibilite.md](accessibilite.md) | Clavier, étiquettes, contrastes |
| [code-et-architecture.md](code-et-architecture.md) | Dossiers, où ranger quoi, TypeScript |
| [performances.md](performances.md) | Pages à la demande, poids des fichiers, images, données |
| [front-et-admin.md](front-et-admin.md) | L'administration dans le projet : un seul code, une seule connexion, une seule base |
| [administration.md](administration.md) | Ce que fait chaque rubrique de l'admin, ses fiches, ses décisions sur le site, l'équipe |
| [donnees-et-backend.md](donnees-et-backend.md) | Fausses données, TanStack Query, API plus tard (Orval) |
| [comptes-et-acces.md](comptes-et-acces.md) | Une personne, plusieurs espaces (« Créer un espace », « Mes espaces »), comptes de démo, connexion, inscription, accès |
| [avis-et-favoris.md](avis-et-favoris.md) | Donner un avis, notes, favoris et dossiers |
| [ecole-et-espace-pro.md](ecole-et-espace-pro.md) | Univers École : fiches, formation, auto-écoles, aperçu, espace pro et ses menus |
| [emploi.md](emploi.md) | Univers Emploi : entreprise, offre, profil professionnel, Postuler, candidatures, talents, admin |
| [consultation.md](consultation.md) | Univers Consultation : le consultant (une personne), « Devenir consultant », vérification par YIBOLO, sa place sur le site (École, Emploi, favoris), ce qui attend |
| [domaines-et-referentiels.md](domaines-et-referentiels.md) | Plusieurs domaines partout ; les listes de référence tenues par l'admin |
| [assistance-et-notifications.md](assistance-et-notifications.md) | Bulle d'aide, Aide et contact, qui est prévenu de quoi |
| [verification.md](verification.md) | Ce qu'il faut vérifier avant de dire « c'est fait » |
| [pieges-connus.md](pieges-connus.md) | Défauts déjà rencontrés (routeur, formulaires, traduction, données, images, Windows) et comment les éviter |
| [git.md](git.md) | Branches, commits, push |
