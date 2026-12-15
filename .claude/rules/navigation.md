# Navigation

## Menus (`src/app/layouts/navConfig.ts`)
Les listes de liens des cadres sont dans `navConfig.ts`, avec des **clés de traduction** (`labelKey`, namespace `common`) et des adresses de `ROUTES` ; le texte est résolu par `t` dans le cadre.
- **Barre du haut** (`Entete`, pages publiques et espace pro) : logo, recherche (`RechercheEntete`), univers en onglets : Accueil · École · Consultation · Emploi. L'univers actif est bleu, souligné de 3 px. Consultation (ouvert à tous les comptes depuis le 2026-12-10) et Emploi ne s'affichent qu'aux comptes connectés ; Emploi est ouvert à une personne (les offres), à une école (les offres, en lecture : sans postuler, décision du 2026-12-04), à un consultant (les offres, Postuler, Mes candidatures, décision du 2026-12-08) et à une entreprise (son espace). Pour un compte connecté, « Accueil » et le logo mènent à sa première page (`account.home`). **Dans un espace de travail** (école, entreprise, consultant ; décision du 2026-12-14) : `EnteteEspace` : le logo, le nom de l'espace (`SelecteurEspace`, « Mes espaces »), la langue, la cloche et le compte, sans univers ni recherche (voir [comptes-et-acces.md](comptes-et-acces.md)).
- **Pied de page** (`PiedDePage`) : logo de la landing et sa devise, Aide et contact · Conditions générales, copyright, sur fond bleu nuit ; seulement pour un **visiteur** (écrans d'inscription ; ailleurs, celui de la landing). **Un compte connecté n'a pas de pied de page** (décision du 2026-12-14 : « trop d'espace, trop visible ») : « Aide et contact » est dans le menu du compte, et « Conditions générales · © 2026 YIBOLO » en une ligne discrète au bas de ce menu.
- **Pages de l'espace personnel** (cadre public) : un espace de travail n'y entre que si la route l'accepte (`page(…, espaces)` de `routes/public.tsx`, `GardePersonnel`) ; sinon « Passer à … ? » ou son tableau de bord.
- **Espace pro d'une auto-école** (`proNavAutoEcole`, `menuPro(type)`) : Tableau de bord · Profil de l'auto-école · Permis & tarifs · Planning · Statistiques · Consultations · Paramètres ; les pages Formations et Contenus la renvoient à ses permis, et une école qui ouvre Permis ou Planning va au tableau de bord (`GardeType`).
- **Espace pro** (`proNav`, `MenuPro`) : Tableau de bord · Profil de l'établissement · Formations (Gérer les formations, Créer une formation) · Contenus et informations (Contenus & actualités, Documents à télécharger, FAQ (Questions fréquentes)) · Statistiques · Consultations · Paramètres. « Tableau de bord » est `end`.
- **Menu du compte** (`MenuCompte`, `AccountMenu.tsx`) : des **lieux** seulement (profil, favoris ou espace pro, paramètres, aide, se déconnecter), et pour une personne **« Mes espaces »** (passer d'un espace à l'autre) et **« Créer un espace »** (décision du 2026-12-14). **Court** (« trop long », 2026-12-15) : l'en-tête (photo, nom, rôle) est lui-même le lien « Voir mon profil » ; « Mes espaces » n'y montre que les autres espaces (l'actif est en tête) ; lignes de 36 px sur ordinateur, 44 px sur téléphone. **Cloche** (`ClocheNotifications`) : un lien vers les notifications, avec le nombre de non lues (`notificationsCompte` ; espace pro : `notifications`).
- Ajouter un menu ou une rubrique **seulement si le canevas le montre**.

## Cadres (`src/app/layouts/`)
| Cadre | Ce qu'il pose |
|---|---|
| `PublicLayout` | `Entete` (68 px ; sur téléphone, barre puis rangée des univers ; dans un espace de travail, `EnteteEspace`), page, bulle d'aide `BulleAide` ; un visiteur : l'en-tête et le pied de page de la landing |
| `ProLayout` | `Entete`, menu de l'établissement dans une carte de 240 px à gauche (`MenuPro`, reste visible au défilement) ; sur téléphone, bouton « Menu de l'espace pro » et tiroir (`Sheet`) qui se ferme après un choix ; bulle d'aide `BulleAide` |
| `AuthLayout` (`AuthShell`, `CadreAuth`, `CarteAuth`) | connexion, inscription, mot de passe oublié, sur le bloc partagé `CadreConnexion` ; ni barre ni menu |
| `LandingLayout` | la landing (gelée, `.theme-client`) |

## Adresses (`src/shared/utils/routes.ts`)
- **Toutes** les adresses viennent de `ROUTES` (liens) et `ROUTE_PATTERNS` (table des routes). Jamais d'adresse écrite à la main, jamais de `#` seul, jamais de lien mort.
- Les adresses sont **en français** et **ne se traduisent pas** :
  - univers École : `/ecoles`, `/ecoles/:type` (`ipes`, `cfp`, `centres-linguistiques`, `autres`), `/ecoles/:type/etablissement/:id/:onglet?`, `/ecoles/formations/:id/:onglet?` ;
  - auto-écoles : `/ecoles/auto-ecoles`, `/ecoles/auto-ecoles/:id/:onglet?` (`formations`, `tarifs`, `planning`, `galerie`, `avis`), `/ecoles/auto-ecoles/:id/permis/:code/:onglet?` (`programme`, `conditions`, `tarifs`, `planning`) ;
  - compte de la personne : `/accueil` (fil : `?vue=enregistres`, `?domaine=`, `?sujet=`, `?q=`), `/accueil/publications/:id`, `/mes-publications` (consultant), `/favoris` (`?type=offres`), `/notifications`, `/profil`, `/profil-professionnel/:onglet?` (`parcours`), `/candidatures` (`?statut=`), `/parametres` ;
  - Emploi d'une personne : `/emploi` (offres ; `?contrat=`, filtres, `?q=`, `?tri=`), `/emploi/offres/:id` (une seule page : détails puis profil recherché ; l'ancien onglet `/profil` y ramène) ; une entreprise y est menée à son espace ; une école lit les offres (liste et fiche, favori, Partager, sans Postuler), et voit « Bientôt » sur les candidatures et le profil professionnel (`GardeEmploi ecoles`) ;
  - espace pro : `/pro/ecole`, `/pro/ecole/profil/:onglet?`, `/pro/ecole/formations`, `/pro/ecole/formations/nouvelle/:onglet?` et `/pro/ecole/formations/:id/modifier/:onglet?` (`presentation`, `admission`), `/pro/ecole/contenus/:onglet?` (Actualités, `documents`, `faq`), auto-école : `/pro/ecole/permis` (Permis & tarifs), `/pro/ecole/planning` (sessions), `/pro/ecole/statistiques`, `/pro/ecole/parametres/:onglet?` ;
  - espace entreprise : `/pro/entreprise`, `/pro/entreprise/profil/:onglet?` (`coordonnees`, `documents`), `/pro/entreprise/offres`, `/pro/entreprise/offres/nouvelle` (`?copie=` : dupliquer), `/pro/entreprise/offres/:id/modifier`, `/pro/entreprise/candidatures` (`?offre=`) ; cadre `EntrepriseLayout` ;
  - administration : `/admin` et ses parties (aperçu d'une fiche publique : `/admin/apercu/ecoles/…`, mêmes pages que le site dans le cadre de l'admin ; `/admin/statistiques`, `/admin/utilisateurs/:onglet?`, `/admin/moderation/:onglet?`, `/admin/signalements/:onglet?`, `/admin/assistance`, `/admin/referentiels…`, `/admin/fonctionnalites`, `/admin/equipe`, `/admin/parametres/:onglet?`), cadre `src/app/layouts/admin/` ;
  - Consultation : `/consultation` (`?vue=formations`), `/consultation/consultants/:id/:onglet?`, `…/:id/demander?service=&creneau=`, `/consultation/salle/:rendezVous`, `/consultation/comparer?ids=`, `/consultation/devis?ids=` ; « Mes consultations » : `/mes-consultations/:onglet?/:id?` (`demandes`, `missions`, `paiements`, `rendez-vous/:id`, `missions/:id`, `devis/:id`, `recu/:paiement`), dans l'espace d'une école ou d'une entreprise `/pro/ecole/consultations…`, `/pro/entreprise/consultations…` ; espace du consultant `/pro/consultant` (`profil/:onglet?`, `services` (`?type=`), `demandes/:id?` (`?statut=`), `demandes/:id/proposition`, `demandes/missions/:id`, `demandes/missions/:id/proposition`, `demandes/devis/:id`, `agenda/:onglet?` (`liste`), `agenda/disponibilites`, `agenda/rendez-vous/:id`, `salle`, `clients/:id?`, `revenus`, `revenus/facture/:id`, `avis`, `statistiques`, `parametres/:onglet?`) ; admin `/admin/consultations/:onglet?` (`demandes`, `missions`, `paiements`, `avis`) ;
  - `/connexion`, `/mot-de-passe-oublie`, `/inscription`, `/creer-un-espace/:type?` (`consultant`, `ecole`, `entreprise`), `/aide`, `/conditions`, `/consultation`, `/emploi`.
- Pages **masquées** (décision du 2026-11-25), sans adresse : préinscription, inscription en auto-école et sa modification, Mon espace et ses dossiers.
- **`/` (la landing) est réservée aux visiteurs** : un compte connecté qui l'ouvre va à `account.home` (`GardeAccueil`).
- **Pages ouvertes aux visiteurs** (décision du 2026-11-30) : la landing, « Aide et contact », « Conditions générales », la connexion, l'inscription, le mot de passe oublié et la page introuvable. Toute autre page mène un visiteur à `ROUTES.signInVers(page)` (`/connexion?retour=…`, `GardeConnexion`), et la connexion le ramène à la page demandée. Tant qu'il n'est pas connecté, la navigation ne change pas : l'en-tête et le pied de page de la landing (`PublicLayout`), la barre de l'app n'apparaît qu'une fois connecté.
- Une nouvelle page : son adresse dans `ROUTES` **et** `ROUTE_PATTERNS`, sa page dans `pages.ts` (`lazy`), sa route dans le fichier du bon cadre.

## Onglets
- Un onglet est **un segment de l'adresse**, pas un paramètre : `/ecoles/ipes/etablissement/ipc/avis`, `/pro/ecole/parametres/securite`. Le premier onglet n'a pas de segment ; un segment inconnu ramène au premier onglet.
- Fiches (établissement, auto-école, permis) : les onglets de `EnteteFiche` ; espace pro : ceux de `EntetePro`. Les deux utilisent `LienActif` avec `tabTriggerClasses` (soulignés de 3 px, `aria-current="page"`).
- `Tabs` (état local) ou `RangeePuces` seulement pour un choix qui n'a pas besoin d'être retrouvé (filtres d'un onglet, « Catégorie de permis »).
- Les **étapes** (inscription) restent dans l'état de la page.

## Fil d'Ariane et retour
- Les pages de l'univers École ont un **fil d'Ariane** (`Ariane`) : « École › Auto-Écoles › Auto-École Conduite Plus › Permis B ». L'espace pro a ses miettes dans `EntetePro`.
- Chaque élément du fil (sauf le dernier) est un lien de `ROUTES`.
- Les boutons « Retour » / « Précédent » des étapes reviennent à l'étape d'avant ; à la première étape, à la page précédente.
- Le défilement revient en haut à chaque page et retrouve sa place au retour arrière (`scrollRestoration` du routeur).

## Routeur (TanStack Router)
- Table des routes dans `src/app/routes/`, un fichier par cadre : `racine.tsx`, `auth.tsx`, `landing.tsx`, `public.tsx`, `pro.tsx`, `developpement.tsx` ; `pages.ts` (pages chargées à la demande) ; `index.tsx` assemble l'arbre et crée le routeur. Motifs : `ROUTE_PATTERNS` (`$id`, segment facultatif `{-$tab}`).
- **Liens** : `Lien` (`src/shared/ui/Lien.tsx`) à la place du `Link` du routeur ; menus et onglets : `LienActif`. Ils acceptent les adresses de `ROUTES`, recherche et ancre comprises.
- **Navigation** : `navigate({ href: ROUTES.… })` ; retour : `useRouter().history.back()`.
- **Recherche dans l'adresse** : `useParametresRecherche()` (comme `URLSearchParams`) ; le routeur garde la recherche en texte simple. Filtres, tri et page des listes y sont gardés.
- **Paramètres** : `useParams({ strict: false })`. État transmis : déclaré dans `HistoryState` (`src/app/routes/index.tsx`).
- Un identifiant inconnu (établissement, formation, auto-école, permis) affiche `MessagePage type="404"`, jamais un autre élément.
