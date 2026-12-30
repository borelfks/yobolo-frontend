# Données et API

## Fausses données aujourd'hui, yibolo-backend plus tard (décision du 2026-11-27)
- **SQLite est retiré.** Les écrans lisent de **fausses données** : `src/data/fausses-donnees/`, un fichier JSON par table (une liste d'éléments dans l'ordre d'affichage). **Aucune donnée écrite dans le code** (décision du 2026-11-24 : « rien en dur »).
- Ce que fait un testeur est gardé **dans son navigateur** (IndexedDB, base `yibolo`, clé `fausses-donnees`) ; si le navigateur refuse (navigation privée stricte), tout marche en mémoire le temps de la visite.
- **Plusieurs onglets** du même navigateur (une école dans l'un, une personne dans l'autre) se préviennent après chaque enregistrement (`BroadcastChannel`, `surChangementExterne` de la source) : les autres relisent la copie et se mettent à jour. Une **fenêtre privée** ou **un autre navigateur** a sa propre copie : ce qui y est fait ne se voit pas ailleurs (pas de serveur tant que yibolo-backend n'est pas branché).
- Les lectures passent par **TanStack Query** (`queryClient` de `src/data/index.ts`, une requête par table, clé `['donnees', table]`).
- **Plus tard, l'API de yibolo-backend** : quand il publiera sa description OpenAPI (springdoc), `npm run api:generate` (Orval, `orval.config.ts`) fabriquera les hooks TanStack Query dans `src/api/generated/`, avec le client axios `src/api/client.ts` (`VITE_API_URL`). On ne la branche que sur demande du porteur du projet.
- Tout passe par **une seule couche de données** (`src/data/`) : changer de source ne touche pas aux écrans.

## La couche de données (`src/data/`)
| Fichier | Rôle |
|---|---|
| `fausses-donnees/<table>.json` | **les données de départ** : une liste d'éléments par table, dans l'ordre d'affichage. La copie de chaque testeur en est faite au premier lancement. C'est là qu'on modifie une donnée de départ |
| `collections.ts` | la liste des tables (`Collections`, `COLLECTIONS`) et le type de leurs éléments |
| `source.ts` | le **contrat** `DataSource` (init, list, put, remove, reset), asynchrone comme un appel réseau |
| `sources/fauxSource.ts` | la source utilisée : les fausses données, copiées dans l'IndexedDB du navigateur (`sources/indexedDb.ts`). `VERSION_DONNEES` : à augmenter quand les fichiers JSON changent (les copies des testeurs reprennent alors les données de départ et gardent leurs ajouts) |
| `index.ts` | **point d'entrée** : `startData()` (dans `main.tsx`), `useCollection`, `useCollectionWhenReady`, `useDataReady`, `data.create / update / put / remove / reset`, `newId`, `queryClient`. Choix de la source : `VITE_DATA_SOURCE` (`faux`) |
| `hooks.ts` | **les lectures**, par sujet : établissements, formations, avis, auto-écoles, sessions, espace pro, comptes, et toutes les données de référence (`useTypeEcole`, `useRegions`, `useVilles`, `useQuartiers`, `useDomaines`, `useDiplomes`, `usePermisCatalogue`, `useIndicateurs`…) |

## Les tables
- **Modifiables par les testeurs** : `etablissements` (aussi les **auto-écoles**, type « Auto-école » : `permis`, `tarifs`, `inclus`, `atouts` ; lues par `useAutoEcoles`, exclues de `useEtablissements`), `formations` (aussi la liste « Gérer les formations » de l'espace pro), `programme` (semestres d'une formation), `sessions` (sessions de permis d'une auto-école, `autoEcoleId`, `debut` relatif « J+n »), `avisEtablissements`, `avisAutoEcoles`, `actualites`, `documents`, `faq`, `utilisateurs`, `preinscriptions`, `inscriptionsAutoEcole`, `favoris` (par compte : `compteId`, ligne `<compte>:<élément>`, `element`), `parametres`, `comptes`, et pour l'accueil connecté `publications` (publiées ou brouillons), `enregistrements` (« Mes enregistrés » d'un compte), `jaimes`, `signalements`, `commentaires` ; et `fichiers` (fichiers joints, data URL), `medias` (photos et vidéos de la galerie d'un établissement, avec leur titre `rubrique`, obligatoire), `piecesEtablissement` (certificat du NIU), `nomenclatureFormations` (secteur › domaine › filière › spécialité › option, pour le nom des formations), `accordsEtablissement` (accords de création et d'ouverture, `nature`, plusieurs par établissement, chacun avec son document), `medias`, `notificationsCompte` (les notifications de **tous** les comptes, personnes et espaces : `le` en ISO, « J-3 10:15 » dans les données de départ ; lu / non lu ; `vers` : la page qu'elle ouvre), `demandesAssistance` (formulaire « Vous ne trouvez pas votre réponse ? », lu et traité dans l'admin), `messagesAssistance` (conversation de la bulle d'aide : `compte:<id>` ou `visiteur:<id>`), `signalementsAvis`, `sessionsActives`, `activiteSecurite`  ; pour l'univers Emploi : `entreprises` (statut « En attente » / « Validée » / « Refusée »), `offres`, `candidatures` (statut « En attente » depuis le 2026-12-15), `brouillonsCandidature` (une candidature d'apprentissage commencée, pas envoyée : lettre, rappel ; 2026-12-29), `entretiens` (entretiens d'embauche ; `quand` en « J+1 09:00 », `proposeLe`, `confirmeLe`, `termineLe` en « J-2 09:00 »), `profilsPro` (profil professionnel, un par compte, validé par l'admin), `avisTalents` (avis des entreprises sur un talent), `languesEmploi` (langues de l'Emploi, tenues par l'admin dans Référentiels › Emploi) (le domaine d'une entreprise vient de la liste « Domaines d'activité », `domainesExpertise`, tenue par l'admin dans Référentiels) ; pour l'administration : `moderations` (contenus masqués, clé `table:id`), `statutsComptes` (comptes, établissements et auto-écoles suspendus), `journal`, `historiques`, `fonctionnalites`, `parametresPlateforme`, `preferencesNotifications`, `statistiquesJournalieres`, `sourcesVisites`.
- **De référence** (lues par les écrans, modifiables dans `fausses-donnees/`) : `typesEcole`, `tuilesAnnuaire`, `diplomes`, `regions`, `villes`, `quartiers`, `programme`, `permis`, `roles`, `visites`, `sourcesVisites`, `sessionsActives`, `activiteSecurite`, `indicateurs`, `formationsPopulaires`, `rubriquesGalerie` (titres proposés pour la galerie ; `pour: 'auto-ecole'` : ceux des auto-écoles) ; pour l'accueil connecté : `domainesExpertise`, `experts` (aussi les **consultants inscrits** : `compteId`, `statut` « En attente » / « Validé » / « Refusé », justificatifs ; `useExperts` ne rend que les validés), `bandeauxAccueil`, `sujetsPublication` ; pour la Consultation (lots 1 et 2) : `servicesConsultant` (masquables par l'admin, `useVisibles`), `expertisesConsultant`, `experiencesConsultant`, `realisationsConsultant`, `avisConsultants`, `disponibilitesConsultant` (une ligne par consultant ; jours fermés en « J+n »), `documentsConsultant` ; lots 3 et 4 : `rendezVous` (`quand` en « J+2 10:00 »), `demandesConsultation` (`creneaux` en « J+n HH:mm »), `paiementsConsultation` (simulés, part de YIBOLO `commission`), `messagesConsultation` (salle et mission) ; lots 5 à 7 : `missions` (étapes et livrables, échéances en « J+n »), `demandesDevis`, `devisConsultant`, `retraits` ; formations (2026-12-15) : `sessionsFormation` (`quand` et `fin` en « J+9 09:00 », « J+10 16:00 » : du premier jour à l'heure de début au dernier à l'heure de fin ; places, prix d’une place), `inscriptionsFormation` (une place payée, `paiementId`).
- Types dans `src/shared/types.ts`.
- Les enregistrements de la maquette qui ne sont rattachés à aucun établissement précis portent `etablissementId: '*'` (`POUR_TOUS`) : ils s'affichent pour **tous** les établissements. Ce qu'un testeur crée porte le **vrai** identifiant.
- Un élément ajouté s'affiche **avant** ceux de départ.
- **Comptes** (`comptes`) : e-mail, téléphone, rôle, établissement géré, statut (`Validé` : actif dès l'inscription, pas de validation par YIBOLO), mot de passe **haché** (`sha256(sel + ':' + mot de passe)`, `src/shared/utils/motDePasse.ts`). Voir [comptes-et-acces.md](comptes-et-acces.md).

## Lectures par pages (le fil de l'accueil, décision du 2026-12-14)
- Le fil ne lit **pas toutes les publications** : il demande une page (10) à la couche de données, puis la suivante au défilement (`usePagesDuFil` de `hooks.ts`, `useInfiniteQuery` de TanStack Query). Un changement de filtre repart de la première page.
- `src/data/fil.ts` (`lirePageDuFil`) calcule aujourd'hui la page sur les fausses données (publiées, pas masquées, d'un expert vérifié et non suspendu ; filtres, recherche, tri), avec une petite attente simulée à la première demande d'une page suivante. **yibolo-backend devra offrir** `GET /publications?tri=&domaines=&sujets=&experts=&recherche=&enregistreesPar=&debut=&taille=` → `{ publications, total, suivante }` ; seule cette fonction changera.
- Une écriture dans une table dont dépend le fil (publications, experts, commentaires, moderations, statutsComptes, enregistrements) le fait relire (`declarerLectureParPages`, `index.ts`).
- Les colonnes de l'accueil (experts, sujets du moment, chiffres) lisent encore toute la table : à passer en lectures dédiées (comptes calculés par le serveur) quand l'API sera branchée.

## Ce que l'équipe YIBOLO masque ou suspend
- Le site lit les avis, publications, commentaires, actualités, documents et médias par **`useVisibles(table)`** (`src/data/hooks.ts`) : une ligne masquée par l'admin (`moderations`) n'apparaît plus.
- `useEtablissements()` et `useAutoEcoles()` ne rendent pas un établissement suspendu (`statutsComptes`, `useSuspendus`) ; l'admin passe `{ avecSuspendus: true }`. La connexion refuse un compte suspendu ou celui d'un établissement suspendu.

## Règles pour les écrans
1. **Toute donnée** affichée vient d'un hook de `@/data/hooks` (ou de `useCollection` de `@/data`). **Jamais de tableau de données, de chiffre ou d'image de contenu écrit dans un composant.** Ce qui reste dans le code, c'est la **configuration** : correspondance adresses ↔ types d'école (`modules/ecole/etablissements/schoolTypes.ts`), icônes et couleurs, images décoratives des bandeaux, valeurs par défaut d'un nouvel élément.
2. Pas de hook dans une boucle ni une condition (ni après un `return` anticipé) : lire la liste une fois, puis `find` / `filter`.
3. **Écrire** : `await data.create(...)`, `data.update(...)`, `data.remove(...)`, puis le `toast` et la navigation habituels. L'écran se met à jour seul.
4. Une page qui lit la base attend qu'elle soit prête (Suspense → `PageLoader`). Un cadre ou un fournisseur qui ne doit pas attendre utilise `useCollectionWhenReady` / `useDataReady`.
5. `shared/` peut importer `@/data`. `src/data/` n'importe ni `modules/` ni `app/`.
6. **La landing n'utilise pas la base et ne doit pas être modifiée.**

## Chiffres : calculés à partir de la base (décision du 2026-11-25 : « je veux les vraies données »)
- **Aucun chiffre de l'univers École n'est recopié de la maquette.** Tout est calculé dans `src/data/hooks.ts` à partir des lignes : note et nombre d'avis d'un établissement ou d'une auto-école (moyenne de ses avis), répartition des étoiles, nombre de formations publiées, nombre d'établissements par type (annuaire, onglets), par région et par ville (`useEtablissementsParLieu`), domaines et diplômes (formations publiées qui y mènent), nombre de photos.
- Les hooks rendent les objets avec leurs chiffres (`useEtablissements`, `useAutoEcoles`, `useTypesEcole`, `useTuilesAnnuaire`, `useDomaines`, `useDiplomes`, `useRepartitionEtablissement`, `useRepartitionAutoEcole`) : un écran n'écrit jamais un chiffre dans la base, il écrit la ligne (un avis, une formation) et le chiffre suit seul.
- Sans avis : « Pas encore d'avis » (`NoteCourte`, `AucunAvis`), jamais « 0/5 ». Un domaine, un diplôme, une région ou une ville sans établissement ni formation ne s'affiche pas.
- Un chiffre que la base ne connaît pas ne s'affiche pas (ex. nombre de candidats « formés » d'une auto-école, masqué).
- **Espace pro** : vues des fiches et des formations, provenance et téléchargements sont **mesurés** (table `evenements`, `mesurer` / `useMesureALaVue`, `src/shared/utils/mesures.ts`) ; `useStatistiques` calcule tout sur la période (date-fns). Une vue faite par l'établissement lui-même ne compte pas.
- Aucun contenu « pour tous » (`etablissementId: '*'`) dans la base de départ : chaque fiche ne montre que ce qui lui appartient.

## Écrire une date dans la base
- **Date relative dans les fausses données** : un champ `le` peut s'écrire « J-3 10:15 » (il y a 3 jours à 10 h 15) ; il devient une vraie date (ISO) au moment où le navigateur copie les données (`sources/fauxSource.ts`). C'est le cas des événements des statistiques (`evenements`, un an de vues pour l'IPC, le CFP du BTP, le Centre Linguistique et Conduite Plus ; une vue de permis a pour `formationId` `<auto-école>:<code>`) et des avis de départ : ils restent « récents » quel que soit le jour de la démonstration.
- Horodatage technique (`le`, `envoyeeLe`…) : `new Date().toISOString()`.
- Date lisible gardée dans une donnée (« 27 nov. 2026 ») : `dateDesDonnees()`, **toujours en français** (voir [dates-et-nombres.md](dates-et-nombres.md)).

## Changer une donnée de départ
1. Modifier `src/data/fausses-donnees/<table>.json` (une ligne = un élément), **par un script qui garde la forme du fichier** (certains sont compacts, comme `etablissements.json`) : le diff ne doit montrer que les lignes changées.
2. Augmenter `VERSION_DONNEES` dans `sources/fauxSource.ts` (158 au 2026-12-30) : à leur prochaine visite, les copies des testeurs reprennent les nouvelles données de départ **en gardant ce qu'ils ont ajouté** (comptes, espaces, profils, candidatures, favoris, avis… ; décision du 2026-12-24, après un compte de testeur perdu). Chaque copie garde la liste des données de départ qu'elle a reçues (`depart`) : le reste est un ajout du testeur, gardé ; une donnée de départ retirée des fichiers ne revient pas. Ce qu'un testeur avait **modifié ou supprimé** dans les données de départ revient tel que dans les fichiers : le dire au porteur du projet. Si la **forme** d'un champ change, adapter aussi les lignes gardées (`avecLesAjouts`).
3. Un champ qui change de forme (un domaine → plusieurs domaines) se change dans **toutes** les lignes de départ, le type et chaque lecture.

## Brancher l'API plus tard
1. yibolo-backend publie sa description OpenAPI ; `npm run api:generate` (Orval) écrit les hooks dans `src/api/generated/`.
2. Soit une source `src/data/sources/<api>.ts` qui respecte `DataSource` (ajoutée à `SOURCES`, choisie par `VITE_DATA_SOURCE`), soit les hooks générés appelés depuis `src/data/hooks.ts`. Les écrans ne changent pas.

## Plus de panneau « Données de test »
Le panneau est retiré de l'interface (décision du 2026-11-25). L'export et l'import d'un fichier `.sqlite` n'existent plus (SQLite retiré le 2026-11-27) ; `data.reset` reste.

## Ce qui reste dans le stockage local (`localStorage`)
| Clé | Contenu |
|---|---|
| `yibolo:compte` | identifiant du compte connecté avec « Se souvenir de moi » (sinon dans le stockage de la visite, `sessionStorage`) |
| `yibolo:avis-utiles` | avis marqués « Utile » par ce navigateur (le nombre est dans la base) |
| `yibolo:inscription-v2:<auto-école>:<permis>` | brouillon d'inscription en auto-école (page masquée) |
| `yibolo:langue` | langue choisie |
| `yibolo:aide-visiteur` | identifiant de la conversation d'aide d'un visiteur (navigateur) |
| `yibolo:aide-debut:<conversation>` | début de la « nouvelle conversation » de la bulle d'aide (les messages d'avant restent dans l'historique) |

La copie des fausses données est dans l'IndexedDB du navigateur (base `yibolo`, clé `fausses-donnees`). Vider les données du navigateur la remet à zéro.

## Données de la maquette
1. Les valeurs de départ (`fausses-donnees/`) sont celles de la maquette (noms, dates, textes, photos) ; elles ne contiennent **aucun chiffre calculable** (notes, nombres d'avis, de formations, d'établissements) : ces chiffres sont calculés.
2. Les données restent **en français** : on ne modifie pas les données pour traduire (voir [traduction.md](traduction.md)).

## Découpage territorial
- Tables de référence `departements` (`id`, `region`, `nom`, `chefLieu`) et `arrondissements` (`id`, `departement`, `nom`, `ville`), reprises du fichier `decoupage-cameroun.csv` de yibolo-backend (58 départements, 360 arrondissements). Lecture : `useDecoupage()` ; tri et ville : `src/shared/utils/geographie.ts`.
- Un lieu saisi garde `region`, `departement`, `arrondissement`, `quartier` et la `ville` déduite (pour l'affichage et les recherches existantes).
