# Domaines, listes de référence et choix multiples

## Partout où il y a un domaine, on en choisit plusieurs (décision du 2026-12-04)
| Qui | Champ | Où on le saisit | Où il se voit |
|---|---|---|---|
| Personne | `metiers`, `domaines`, `specialites` du profil professionnel | Profil professionnel › Poste recherché | fiche et vignette du talent, recherche et filtres des talents, « Votre profil et cette offre », Postuler, dossier d'une candidature, admin (fiche de la personne) |
| Entreprise | `domaines` | inscription, Profil de l'entreprise | tableau de bord, menu, offres, fiche dans l'admin, listes et export de l'admin |
| Offre | `domaines` (« Domaines du poste ») | Publier / Modifier une offre (parmi **tous** les domaines de YIBOLO, le premier de l'entreprise par défaut) | vignette, fiche, filtre et recherche des offres, gestion des offres, modération, référentiels |
| Expert (consultant) | `domaines` | données | accueil (domaines d'expertise), favoris, admin (liste, fiche), référentiels, statistiques, vue d'ensemble |
| Filtres | — | listes des offres, des talents, Modération › Publications | choix multiple avec recherche (`ListeMultiple`, `ariaLabel`, `className`) |

- Saisie : `ListeMultiple` (`grand` 48 px dans un formulaire) pour une liste connue ; **tout champ « Domaine » a une recherche** (`recherche={tc('formulaire.rechercherDomaine')}`, sur `ListeMultiple` comme sur `ListeDeroulante` ; 2026-12-28) qui **se comporte comme celle des filières** : chaque domaine a ses **métiers et mots liés** (`motsCles` de `domainesExpertise`, tenus par l'admin dans Référentiels › Domaines d'activité, fenêtre « Renommer » ou « Ajouter ») ; on tape « Comptable », la liste propose « Comptabilité » avec « Métier ou mot lié : Comptable » dessous (`useMotsClesDomaines`, `shared/hooks/`) ; partout : formulaires, filtres des offres, des talents, des consultants, de la page d'un consultant, Modération ; `ListeEtiquettes` pour des valeurs libres (métiers, spécialités, compétences).
- Affichage des noms : **une seule fonction**, `nomsDesDomaines` / `useNomsDomaines` (`src/data/hooks.ts`) ; jamais une recopie.
- Un changement de type (`string` → `string[]`) se répercute **partout** : types, données de départ (`VERSION_DONNEES` augmenté), lectures, filtres, admin, statistiques, référentiels, règles.

## Les listes de référence
| Liste | Table | Tenue par | Sert à |
|---|---|---|---|
| Domaines d'activité | `domainesExpertise` | admin (Référentiels) | experts, entreprises, offres, profils professionnels ; **une seule liste** (plus de « secteurs d'activité ») |
| Nomenclature des formations | `nomenclatureFormations` | admin (Référentiels › Formations) | nom des formations (secteur › domaine › filière › spécialité › option), filières de la fiche ; **choisir une filière** (profil professionnel, « Publier une offre », filtre « Filières » des offres) : une liste avec recherche où l'on peut taper une spécialité, une option ou le domaine ; elle propose la filière qui les contient, et c'est la filière qui est enregistrée (`useMotsClesFilieres`, 2026-12-28) ; **filières d'une offre d'emploi** (2026-12-24) ; **le domaine de chaque formation** (celui de sa filière : une seule liste de domaines de formation, 2026-12-21) ; **icône et couleur** d'un domaine ou d'une filière (`icone`, `couleur`), montrées sur le site |
| Diplômes | `diplomes` | admin | formations des écoles ; **icône et couleur** (`icone`, `couleur`), sur la page « Diplômes » des écoles |
| Permis | `permis` | admin | auto-écoles |
| Langues de l'Emploi | `languesEmploi` | admin (Référentiels › Emploi) | offres, profils professionnels, langues de travail d'un consultant |
| Types d'offre (Emploi, Stage, Contrat d’apprentissage), niveaux, expériences, fonctions, tailles | fixes (`common`, clé `emploi`) | code (avec leur usage affiché dans l'admin) | offres, profils, inscription |
| Titres de la galerie | `rubriquesGalerie` (`pour: 'auto-ecole'` pour les auto-écoles) | admin (Référentiels › Galerie) | Profil › Médias |
| Sujets | `sujetsPublication` | admin | publications |
| Découpage géographique | `regions` (avec leur `pays`), `departements`, `arrondissements` | admin | lieu de tout compte (`ChampsLieu`) ; le quartier reste un texte libre ; le pays de la Localisation des offres ; **une ville choisie seule** (sans la région : dossier du candidat, expérience d'un consultant) **ou plusieurs** (« Villes souhaitées » du profil professionnel) : les 329 villes des arrondissements, rangées par région, avec une recherche où le nom d'une région trouve ses villes (`useVillesDuDecoupage`, `ListeDeroulante recherche`, `ListeMultiple recherche` avec `groupe` ; 2026-12-28) ; la table `villes` (30 villes, avec photo) ne sert qu'aux listes de l'École |

- Un élément **désactivé** n'est plus proposé ; il reste affiché là où il est déjà utilisé.
- Un élément **utilisé** ne se supprime pas (« Utilisé par … »).
- Les listes sont proposées **dans l'ordre de l'admin**, éléments actifs seulement (`estActif`, `rangDe`, `actifsDansLOrdre`, `src/shared/utils/referentiels.ts`).
- Les valeurs restent en français dans les données ; on les traduit à l'affichage quand ce sont des valeurs fixes (voir [traduction.md](traduction.md)).
