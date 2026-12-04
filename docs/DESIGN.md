# DESIGN — YIBOLO (front et admin)

La référence est le **canevas YIBOLO** : chaque écran a sa planche à **1440 px** (ordinateur) et à **390 px** (téléphone). Ce document décrit le système qui permet de le reproduire à l'identique ; la page **/design-system** (développement) montre tous les composants, avec leurs variantes et leurs états. L'administration (`/admin`), dans ce dépôt, utilise les mêmes composants (un seul code).

## 1. Principes
1. **Identique au canevas** : mise en page, textes, couleurs, espacements, icônes. Ce que le canevas ne montre pas (états, erreurs) suit les blocs existants.
2. **Incohérence entre deux planches** : on garde la version cohérente (la plus fréquente, ou celle du composant partagé) et on le signale (décision du 2026-11-27).
3. **Jetons seulement** (`src/app/styles/theme.css`, noms shadcn) : jamais `[#…]`, `text-[…px]` ni `style={{ color }}`. Une valeur du canevas qui manque devient un jeton.
4. **Toujours en composants**, à 4 niveaux : briques shadcn → blocs → composants métier → pages qui assemblent (voir `.claude/rules/composants.md`).
5. **Pas de mode sombre.** Animations rares et courtes, toujours avec `motion-reduce:`.
7. **Sobre et moderne** : pas d'empilement de cartes blanches, pas de page « extravagante » ; un seul modèle par type d'écran (toutes les listes, toutes les fiches, tous les espaces se ressemblent). Les attentes du porteur du projet : `.claude/rules/attentes-du-porteur.md`.
6. La **landing** (`/`) est une copie gelée de yibolo-client : sa mise en page, ses arrondis et son espacement (`.theme-client`) ne changent pas ; depuis le 2026-11-30 elle a la police (Plus Jakarta Sans) et les couleurs du canevas (texte bleu nuit, gris, bordures, bouton bleu, bande du bas grise). L'orange ne sert plus qu'au décor (« ici ! », traits, carte École).

## 2. Couleurs (jetons)
| Rôle | Jeton | Valeur |
|---|---|---|
| Fond des pages | `background` | #F4F6FA |
| Cartes, menus | `card`, `popover` | #FFFFFF |
| Texte principal | `foreground` | #0B1B3F |
| Texte secondaire | `foreground-soft` | #3C4660 |
| Texte d'appoint | `muted-foreground` | #4A5670 |
| Texte en retrait | `subtle-foreground` | #66718A |
| Bordures · bordures fortes | `border` · `border-strong` | #E0E4EC · #C9D0DD |
| Bordure des champs | `input` | #9AA5BA |
| Bleu YIBOLO · survol | `primary` · `primary-hover` | #1F55E6 · #1843B8 |
| Bleus pâles | `primary-strong`, `primary-soft`, `primary-tint`, `primary-wash`, `primary-line` | #1843B8, #EEF3FD, #E8EFFD, #F3F7FF, #DCE6FC |
| Vert (publié, vérifié, puce active) | `success` (+ `-bright`, `-soft`, `-wash`, `-line`) | #0F7A55 |
| Rouge (erreur, suppression) | `destructive` (+ `-hover`, `-soft`, `-wash`, `-line`) | #D92D4B |
| Ambre (attention, étoiles) | `warning` (+ `-bright`, `-strong`, `-deep`, `-soft`) | #E0A500 |
| Tons (badges, pastilles) | `tone-violet`, `tone-teal`, `tone-pink`, `tone-orange` (+ `-soft`) | |
| Graphiques | `chart-1` … `chart-5`, `chart-grid` | bleu, vert, ambre, violet, bleu canard |
| Barre du haut, pied de page | `surface-search`, `footer-foreground` | #EDF2FA, #C9D3E6 |
| Logo (celui de la landing) | `marque`, `marque-texte`, `marque-devise` | #1D4ED8, #18181B, #5F5F66 |

## 3. Texte
- Police **Plus Jakarta Sans** (hébergée) ; le logo et la landing utilisent **Geist**.
- Tailles : courant 14 px (`text-sm`), appoint 13 px (`text-meta`), boutons et onglets 15 px / 700 (`text-ui`), en-têtes de tableau 12 px capitales.
- Tailles du canevas en jetons : `text-micro` 10 · `text-legende` 11 · `text-intro` 17 · `text-titre-sm` 22 · `text-titre-md` 26 · `text-titre` 28 (titre de page, 800) · `text-titre-lg` 30 · `text-titre-xl` 32 · `text-titre-2xl` 34 · `text-chiffre` 44 · `text-chiffre-xl` 56. Une taille ajoutée se déclare aussi dans `src/shared/utils/cn.ts`.

## 4. Formes, ombres, largeurs
- **Boutons en pilule** : 40 px (32, 36, 44 selon l'usage). **Champs** 44 à 48 px, arrondis à 6 px. **Cartes** arrondies à 10 px, bordure, sans ombre. **Badges** 24 px. **Puces** 32 px (actives en vert ou en bleu nuit selon l'usage). **Onglets** 48 px, soulignés de 3 px.
- **Ombres** : `shadow-raised`, `shadow-thumb` (bouton sur photo), `shadow-card-hover` (vignette survolée), `shadow-floating` (menus), `shadow-dialog` (fenêtres), `shadow-bar` (barre du haut), `shadow-account`, `shadow-drawer`, `shadow-panel`, `shadow-search`.
- **Largeurs** : pages publiques `max-w-page` (1128 px), barre du haut et pied de page `max-w-bar` (1240 px), espace pro `max-w-pro` (1280 px).
- **Téléphone (390 px)** : cartes sur toute la largeur avec un filet en haut et en bas ; rangées de puces qui défilent de côté ; jamais de défilement horizontal de la page.

## 5. Cadres
| Cadre | Description |
|---|---|
| Barre du haut (`Entete`) | 68 px : logo, recherche, univers en onglets (Accueil · École · Consultation · Emploi), langue, cloche, menu du compte ; sur téléphone, barre puis rangée des univers |
| Pied de page (`PiedDePage`) | bleu nuit : logo et devise, Aide et contact · Conditions générales, copyright |
| Espace pro et espace entreprise (`CadrePro` : `ProLayout`, `EntrepriseLayout`) | menu dans une carte de 240 px qui reste visible au défilement (tiroir sur téléphone), page à droite ; même barre du haut que le site |
| Administration (`AdminLayout`) | menu latéral de l'admin (tiroir sur téléphone), barre du haut de même apparence que celle du site |
| Connexion (`CadreConnexion`) | formulaire de 400 px à gauche, photo et points de la marque à droite (ordinateur) |
| Pages de compte (`CadreCompte`, `CadreMonCompte`) | menu de 240 px (puces sur téléphone), page à droite ; « Mes favoris » d'une école est une rubrique de son espace pro, pas une page de compte |

## 6. Composants
- **Briques** (`src/shared/shadcn/`) : Button, Badge, ToggleGroup, champs (Input, Textarea, Select, Checkbox, RadioGroup, Switch, Command), Tabs, Breadcrumb, Pagination, DropdownMenu, Dialog, AlertDialog, Sheet, Tooltip, Popover, Card, Table, Separator, Avatar, Progress, Skeleton, Chart, Accordion, ScrollArea, Toggle, sonner.
- **Blocs** (`src/shared/blocs/`) : chargement (Spinner, PageSpinner, SpinnerOverlay), squelettes, états (MessagePage, EmptyState, ErrorState), ChargementDonnees, BandeauHorsLigne, formulaire (Champ, ChampTexte, ChampTelephone, ChampMotDePasse, JaugeMotDePasse, CaseACocher, ListeDeroulante, **ListeMultiple**, **ListeEtiquettes**, Encadre, Conseil, BarreEtapes, PieceAJoindre, **PiedFormulaire**), **Fenetre** (`pleinEcranMobile`), **BarreActionMobile**, ModaleSiteWeb, logo (MarqueYibolo, SymboleYibolo), ChoixLangue, CadreConnexion, CadreCompte, VisionneuseMedias, CarteLieu (Google Maps), blocs des espaces (BlocsPro, BlocsTableau, BadgesEmploi) et des pages de gestion (EntetePage, Cartes, Barres, ChoixPeriode, GraphiqueBarres, Rangees, TableauDonnees, FiltreDeroulant).
- **Métier de l'univers École** : Ariane, Carte, NoteCourte, CoeurFavori, BoutonFavori, RangeePuces, EnteteFiche, GrilleFiche, BoutonPartager (`icone`), TuileAlbum, TuilePhoto, TuileVideo, listes (EnteteListe, RechercheListe, FiltreListe, BarreResultats, MenuTri, PaginationListe, VignetteEcole), avis (ResumeAvis, ArticleAvis, ActionsAvis, ModaleAvis). L'Emploi réutilise les listes et les fiches de l'École (offres, talents).
- Tableau complet « quel composant pour quoi » : `.claude/rules/composants.md`.

## 7. Comportements communs
- **Boutons de formulaire collés en bas** de l'écran pendant le défilement (`PiedFormulaire`) : à leur place, rien que les boutons ; quand ils flottent, une bande blanche légère et un filet ; à droite sur ordinateur, pleine largeur sur téléphone.
- **Bouton principal désactivé : gris** (fond `secondary`, texte `input`), jamais bleu pâli ; « Enregistrer » d'un formulaire de modification reste gris tant que rien n'a changé, bleu dès qu'une information change.
- **« Quitter sans enregistrer ? »** avant de perdre une saisie.
- **Barre d'action fixée en bas** sur téléphone pour une fiche où l'on agit (offre : Postuler, cœur, Partager) ; formulaire important en **pleine page** sur téléphone.
- Visionneuse plein écran, galerie en albums, une seule pagination.
- Détail : `.claude/rules/ergonomie.md`.

## 8. États
Chaque écran prévoit : chargement (squelette de la même forme), vide (`EmptyState` avec une action), erreur (`ErrorState` avec « Réessayer »), accès refusé et 404 (`MessagePage`), hors connexion (`BandeauHorsLigne`), messages éphémères (sonner). Voir `.claude/rules/erreurs-et-etats.md`.

## 9. Images et logo
- Photos découpées du canevas et de la maquette dans `public/images/maquette/`.
- **Logos des écoles et des entreprises** sans logo de la maquette : logos **originaux** (sigle et icône du métier, SVG, `public/images/logos/`), jamais le vrai logo d'une organisation.
- **Bannières** (`public/images/bannieres/`, 1600 × 600) : photos libres de droits (CC0, domaine public), **avec des personnes africaines** ou sans personne, sans filigrane, marque ni personnalité connue.
- Logo : **celui de la landing**, partout (barre du haut, pied de page, connexion ; front et admin) : carré bleu de 24 px, « Yibolo » en Geist, devise « Apprendre · Évoluer · Réussir » dessous à partir de `sm`.
- Icônes : lucide-react uniquement.
