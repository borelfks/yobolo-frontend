# L'univers École et l'espace pro

Ce qui a été décidé, écran par écran, pour les établissements (IPES, CFP, Autres) et les auto-écoles. Le détail des écrans est dans [SPECIFICATIONS.md](../../docs/SPECIFICATIONS.md) ; l'historique dans [DECISIONS.md](../../docs/DECISIONS.md).

## Principes
1. **Une auto-école est une école** (décision du 2026-12-03) : même table (`etablissements`, type « Auto-école »), même espace pro, même compte ; dans l'admin, les listes, les chiffres et les statistiques, jamais de rubrique, d'onglet ou de compteur séparé. Seuls ses écrans propres (Permis & tarifs, Planning) diffèrent.
2. **Ce que l'école saisit est ce que la fiche affiche**, et rien d'autre : pas de texte figé commun à toutes les écoles ; une rubrique vide ne s'affiche pas.
3. **Pas de validation par YIBOLO** : compte actif dès l'inscription, formation publiée dès l'enregistrement, pièce ajoutée « Validé ». L'admin peut ensuite vérifier les accords, retirer le badge, masquer une formation.
4. **Les chiffres sont calculés** (note, avis, formations, filières, établissements par type, région, ville) ; les statistiques sont **mesurées** (`evenements`).
5. **Plus de frais de formation** nulle part ; **plus d'horaires** ; **plus de RCCM** pour une école.

## Créer une école (depuis son compte, décision du 2026-12-14)
La personne inscrite ouvre « Créer un espace » › **Créer une école** → Infos (**type d'établissement**, dans une **liste déroulante** avec la description du type dessous : IPES, CFP, Centre linguistique, Auto-école, Autre établissement ; nom de l'établissement, sigle, responsable (prérempli avec son nom) et sa **fonction** en liste, téléphone, e-mail, lieu, adresse ; ni mot de passe ni code) → Documents (au moins un **accord de création** et un **accord d'ouverture**, chacun avec autorité, numéro, dates et document ; NIU et son certificat) → « Créer mon espace » : elle entre dans l'espace pro de l'école. Une école par personne (un espace de chaque type, comme yibolo-client) ; elle passe de son espace personnel à l'école par « Mes espaces ».

## Page École (`/ecoles`, remarques du client du 2026-12-19)
- En haut, les **cartes des types** (`TypesEcole` : Toutes les écoles, en bleu, puis IPES, CFP, Centres linguistiques, Auto-écoles, Autres, avec leur nombre) : chacune **mène à la liste de son type** ; sur téléphone, 3 par ligne, compactes (les six visibles d'un coup).
- La recherche garde **sa forme** (carte blanche, « Que cherchez-vous ? ») ; ses filtres sont ceux de la maquette, **sur une ligne** : « Rechercher une école », **Localisation** (région, ville ou quartier), **Type d’école** (libellé en gras, choix ou aide dessous), « Rechercher » ; plus de recherches fréquentes. Pas de bandeau ni de barre bleue : refusés (« remets mon design »).
- Sans filtre : une **rangée qui défile seule** (`CarrouselEcoles`, sans flèches : toutes les 2 s, les 4 cartes visibles partent ensemble ; les meilleures écoles de chaque type en alternance, un multiple de 4, `aLaUne`), puis, sous un trait, **toutes les autres mélangées**, sans rangée par type, triées et paginées. Avec un filtre : tous les résultats.
- Chaque vignette porte **son type** sur la photo (IPES, CFP, Centre linguistique, Auto-école, Autre), dans toutes les listes.

## Listes IPES, CFP, Centres linguistiques, Autres, Auto-écoles (maquette, pages 18 à 20 ; 2026-12-19)
- Sous les pilules des types, **la barre de filtres** (`BarreFiltres`, `ChampFiltre`), dans le style de l'application : « Rechercher un IPES, une formation… » et « Rechercher », puis **Région · Ville · Filière · Niveau / Diplôme · Cours (Jour/Soir)** ; auto-écoles : **Région · Ville · Permis** (les tuiles « Les permis » choisissent le même filtre). Un choix par filtre, le nombre d'écoles à côté de chaque option, tout dans l'adresse ; deux par ligne sur téléphone.
- **Les autres types n'y apparaissent plus** (plus de pilules) : à leur place, la **rangée de cartes** de la maquette (`CartesLiens`) : **IPES (n) · Filières · Diplômes · Régions · Villes · Cours (Jour/Soir)** (centre linguistique : Langues, Attestations), chacune une page du type (`/ecoles/ipes/filieres`, `…/diplomes`, `…/regions`, `…/villes`, `…/cours`), avec la même barre de filtres ; la colonne de gauche (`ColonneChoix`) reprend le même filtre (`region`, `ville`, `diplome`) ou le sien (`domaine`, `mode`) ; sur téléphone, elle devient une liste déroulante :
  - **Filières** : les domaines de formation **de la nomenclature de l'admin** à gauche (le domaine d'une formation est celui de sa filière, une seule liste, 2026-12-21) ; cartes des filières (« 2 IPES · 6 formations ») vers la liste filtrée ; **chaque filière et chaque domaine a son icône et sa couleur** (calculatrice, ordinateur, stéthoscope…), aussi dans la liste « Filière » de la barre (« important », 2026-12-20) : celles que **l'admin a choisies** dans la nomenclature, sinon celles que le nom suggère (`useIconeFormation`) ;
  - **Diplômes** : niveaux **à cocher** à gauche (plusieurs possibles, `ColonneCases`, `?diplome=…&diplome=…`) ; cartes des diplômes (« 9 formations ») avec **leur icône et leur couleur choisies par l'admin** (Référentiels › Diplômes ; sinon d'après le nom : chapeau pour le BTS, document à ruban pour la licence, rosette pour le master…, `useIconeDiplome`) ; puis les formations, une par ligne (`LigneFormation`) ;
  - **Régions**, **Villes** : leurs photos et leur nombre d'écoles ; un choix montre ses écoles ; les villes **à cocher**, rangées par région (une région s'ouvre et se ferme), `?ville=…&ville=…` ;
  - **Cours (Jour/Soir)** : Cours de jour, Cours du soir, Jour & soir **à cocher**, avec leur icône (soleil, lune, flèches ; `MODES_COURS`), `?mode=…&mode=…` ; les formations, une par ligne, le mode en badge de la même couleur.
  Auto-écoles : plus de pilules, pas de rangée (la maquette ne la montre que pour les IPES).
- **Pas de frais** (refusés, rappelé le 2026-12-19), ni carte, ni filtre, ni prix sur une ligne. « Établissement vérifié » n'est plus un filtre.

## Données de départ (2026-12-20 : « mets énormément de données… dans toutes les villes »)
- **242 écoles** : 68 IPES, 56 CFP, 31 centres linguistiques, 38 Autres, 49 auto-écoles, dans **les 10 régions et 30 villes** ; **806 formations** rattachées à la nomenclature (spécialité, filière, domaine, diplôme ; tous les champs obligatoires remplis), des cours de langue, **691 avis**, des agréments (« Établissement vérifié », « Agréée ») et les sessions des auto-écoles. Noms **inventés** (aucune vraie école), logos **originaux** (sigle et icône, `public/images/logos/<id>.svg`), photos reprises de la maquette (pour une auto-école, jamais une photo qui porte le nom d'une autre).

## Fiche publique d'un établissement
- **En-tête comme la maquette** (`EnteteBandeau`, 2026-12-21) : une bande bleu nuit, **la photo de l'école et son logo qui déborde du coin**, sans aucun bord blanc (la photo de gauche n'est jamais celle de la couverture), le nom (**sans badge ni coche** dans l'en-tête, demandé le 2026-12-21 ; « Établissement vérifié » reste sur les cartes des listes), puis note (« 4,7/5 (3 avis) », en blanc et en gras), lieu, type et nombre de formations, chacun avec son icône, **en texte simple séparé par de petits traits** (pas de pastilles, couleur gris clair) ; à droite **la photo de couverture** sur 40 % de la largeur, derrière un fin arc jaune et fondue dans la bande (cachée sur téléphone). **Pas de boutons dans l'en-tête** : contact, « Ajouter aux favoris » et « Partager » sont dans la carte de contact, sur **tous les onglets**.
- Onglets : **Aperçu** · **Formations** · **Informations** · **Avis** · **Galerie**, soulignés, **chacun avec son icône** (maquette « Fiche IPC », 2026-12-21 ; le style de l'application est gardé : en-tête et onglets soulignés, pas de pilules).
- **Plus d'« Autres IPES / CFP / Autres »** (retiré le 2026-12-21).
- **Aperçu**, sur toute la largeur, **disposé comme la maquette** : en haut, sur trois colonnes, la photo **ou vidéo** de présentation (Profil › Médias ; une vidéo porte « Découvrir … »), la **présentation** et ses **points forts sans limite**, les **informations clés** en liste avec une icône par ligne (formations, filières, diplômes, cours, localisation) ; puis **« Nos principales filières »** (calculées, en tuiles avec l'icône et la couleur de l'admin, « Voir plus » vers les formations) et, à droite, **une seule carte** « Contacter l’établissement » (téléphone, e-mail, site, chacun avec son icône ; Appeler, WhatsApp ; puis « Ajouter aux favoris » et « Partager ») : pas de doublon (2026-12-21), pas de préinscription (masquée). **Pas d'actualité dans l'Aperçu** (retirée le 2026-12-21 : elles sont dans l'onglet Informations). Les autres onglets gardent la colonne de contact à droite. Rien ne déborde.
- **Informations** : présentation (un seul texte, celui de Profil › Informations générales), conditions d'admission et calendrier **repris des formations**, contact et localisation (selon la visibilité), actualités, documents, FAQ.
- **Contact** : téléphone principal et secondaire, e-mail, site web en lien, adresse complète ; WhatsApp seulement si l'école a coché « aussi notre numéro WhatsApp » ; **carte Google Maps** (point exact choisi, sinon le quartier).
- **Avis** (maquette, 2026-12-21) : résumé à gauche, pastilles Tous · Étudiants · Anciens étudiants · Entreprises, avis comme avant (Utile · Signaler), « Voir plus d’avis » ; carte de contact masquée pour le moment ; voir [avis-et-favoris.md](avis-et-favoris.md).
- **Galerie** (établissement et auto-école, comme la maquette « Galerie de l'établissement », 2026-12-21 ; `GalerieOnglet`) : à gauche, « Galerie de l'établissement », une phrase, puis « Toutes les photos (n) » et **chaque album avec son icône** (d'après son titre, `iconeAlbum`) et son nombre (liste déroulante sur téléphone) ; la carte de contact y est **masquée pour le moment** (mise en commentaire le 2026-12-21, `cotes`) ; à droite, les albums en grandes vignettes, ou les photos et vidéos de l'album choisi (`?album=`), qui s'ouvrent dans la visionneuse. **En albums**, un par titre (choisi dans une **liste**, obligatoire, dès l'ajout). Pas de durée de vidéo inventée.
- Badge « Établissement vérifié » (accords enregistrés), « Agréée » pour une auto-école (agrément du ministère des Transports).

## « Voir ma page publique » : un aperçu (aussi pour l'admin)
Le même aperçu sert à l'équipe YIBOLO (« Voir la page publique » de l'admin, dans le cadre de l'admin, sans « Répondre ») ; voir [administration.md](administration.md).

L'école voit sa fiche et ses formations **comme un visiteur**, avec le bandeau « Aperçu de votre page publique » et « Retour à mon espace » ; **aucune action** (favori, Contacter, Partager, Appeler, WhatsApp, Donner mon avis, Utile, Signaler, carte cliquable, Télécharger) ; pas d'« Autres IPES / CFP / Autres », ni « À propos de l'établissement », ni « Autres formations » ; elle ne voit que ce qui est à elle et garde **« Répondre »** sous ses avis.

## Formation
- Page : **Détails** · **Programme** · **Conditions d'admission** · **Débouchés** (métiers, **secteurs qui recrutent**, **évolution de carrière**).
- **« Créer une formation »** en **3 onglets** (Informations générales · Présentation · Admission et programme) : nom **composé** depuis la nomenclature (diplôme, secteur › domaine › filière › spécialité › option), durée, type de cours (Jour, Soir), date limite, **date de rentrée** (obligatoire), photo facultative (sinon la bannière), présentation, objectifs, mode de sélection, pièces, programme par semestre, débouchés.
- Boutons : « Annuler » et « Enregistrer et continuer » ; **pas de brouillon, pas d'« Aperçu », pas de statut**.
- « Gérer les formations » : Voir, Dupliquer (formulaire prérempli, rien d'enregistré avant « Enregistrer »), Supprimer ; recherche, filière, tri, pagination.
- Un élément de la nomenclature **désactivé** par l'admin n'est plus proposé.

## Centre linguistique (demande du 2026-12-05)
Un **type d'école** à part entière (`Centre linguistique`, adresse `/ecoles/centres-linguistiques`, pilule « Centres linguistiques »), comme une auto-école : même table, même espace pro, même compte (rôle `autre`), compté dans le total « Écoles » de l'admin, avec sa puce dans Utilisateurs › Écoles. Ses formations sont des **cours de langue**.
- **« Créer un cours »** (même page que « Créer une formation », adaptée) : langue enseignée (liste des langues de l'admin), intitulé libre, **niveaux CECRL** de départ et visé (A1 Débutant à C2 Maîtrise), attestation délivrée (« Attestation de fin de formation », « Certificat de niveau (CECRL) »), **examens préparés** (TOEIC, TOEFL, IELTS, Cambridge English, DELF, DALF, TCF, TCF Canada, TCF Québec, TEF Canada, Goethe-Zertifikat, DELE, HSK), durée (1 à 12 mois), volume horaire, date limite, début des cours, horaires (Jour, Soir), **formules** (intensif, extensif, week-end, cours particuliers, en entreprise), **mode d'enseignement** (présentiel, en ligne, les deux), **public** (enfants, adolescents, étudiants, adultes, professionnels), **test de niveau gratuit** ; présentation, objectifs, admission, programme ; **pas de débouchés**. Listes : `shared/utils/coursLangue.ts` ; libellés : `common`, `coursLangue`.
- **Fiche** : onglet « Cours (n) », « Langues enseignées », chiffres clés Cours, Langues, Attestations ; dans la barre de filtres de la liste, « Langue » et « Attestation » à la place de « Filière » et « Niveau / Diplôme ».
- **Page d'un cours** : langue, niveaux (« B1 → C1 »), durée et volume horaire, début ; attestation, horaires, formules, mode, public, examens préparés, test de niveau ; onglets Détails · Programme · Conditions d'admission ; « Autres cours du centre ».
- **Espace pro** (`proNavCentre`) : Tableau de bord · **Profil du centre** · **Cours de langue** (la liste et son bouton « Créer un cours ») · Contenus et informations · Statistiques · Mes favoris · Paramètres ; tableau de bord en « Cours » et « Langues », sans « Débouchés ».
- Pas de prix, comme toute formation.
- **Données de départ** : 4 centres (Centre de Langues Global à Yaoundé, compte `contact@langues.cm` ; Institut Bilingue de Douala ; Centre de Langues Étrangères de Bafoussam ; Maison des Langues de Buea), 11 cours de langue, des avis et une FAQ ; « Gérer les cours » montre la langue en pastille (ANG, FRA…) et les colonnes Langue, Niveaux, Durée, Début ; les vignettes disent « Début le … ».

## Auto-école
- Fiche : **Aperçu** · **Formations & Permis** · **Tarifs** · **Planning** · **Galerie** · **Avis** ; « Contact & accès » et « Pourquoi nous choisir ? » à droite. Elle montre tout ce que le profil enregistre (présentation, informations clés, site, second téléphone, WhatsApp, plan d'accès).
- **Chaque auto-école a son prix par permis** (`tarifs`) et ce que comprend son tarif (`inclus`) ; planning lu dans `sessions` (dates relatives).
- Page d'un permis : Aperçu · Programme · Conditions · Tarifs · Planning.
- Pas de prix sur les vignettes des listes.

## Espace pro (`/pro/ecole`)
| Menu (établissement) | Menu (auto-école) |
|---|---|
| Tableau de bord | Tableau de bord |
| Profil de l'établissement | **Profil de l'auto-école** |
| Formations (la liste et son bouton « Créer une formation ») | **Permis & tarifs** |
| Contenus et informations (Actualités, Documents, FAQ) | **Planning** |
| Statistiques | Statistiques |
| Paramètres | Paramètres |

- **Tableau de bord** léger : chiffres clés, « À faire », complétude, informations à gérer, actions rapides ; les statistiques détaillées sont dans **Statistiques** (plus de « Derniers avis reçus » ni « Vues de votre page » au tableau de bord, le lien « Voir les statistiques » reste).
- **Profil** : Informations générales (nom, type, **année de création en liste**, présentation, points forts) · Coordonnées (dans la même forme que celles d'une entreprise, 2026-12-15 : téléphone principal et WhatsApp, e-mail, site web, **autres numéros** avec « Ajouter un numéro » (`ListeTelephones`, `autresTelephones`), lieu, adresse et lieu-dit ; puis « Sur la carte » : la carte et la **position** (`PositionCarte`) : « Utiliser ma position actuelle » ou un lien Google Maps complet ; sans site web : fenêtre « Vous n’avez pas encore de site web ? » qui propose que YIBOLO le crée) · Agrément & documents (accords de création et d'ouverture **sur la même page**, chacun avec son document ; NIU ; plus de « Autres documents officiels ») · Médias (logo, bannière, **photo ou vidéo de présentation**, galerie avec titre en liste).
- **Contenus** : Actualités (premier onglet ; texte et date limite sur l'actualité) · Documents à télécharger (**liste de contrôle** des documents attendus : Brochure, Dossier de candidature, Pièces à fournir, Règlement intérieur, Calendrier académique, puis « Autres documents ») · FAQ. Plus d'écran « Présentation de l'établissement ».
- **Statistiques** : période (7 jours, 30 jours, 6 mois), vues, provenance, téléchargements, formations (ou permis) les plus consultées, dernières activités, export PDF (impression du contenu seul).
- **Paramètres** : Compte · Sécurité (vrai mot de passe, **double authentification désactivée par défaut**, sessions, activité) · Notifications (la liste et les réglages **SMS / E-mail** : Avis reçus, Réponses de l'assistance) · Préférences (visibilité des contacts, de l'adresse, des avis ; plus de « Publication des contenus ») · Utilisateurs (inviter, rôle, activer, retirer) · À propos.
- Sur téléphone, le menu s'ouvre en tiroir ; le menu reste visible au défilement sur ordinateur.

## Compte école et navigation
- L'espace de l'école est un **espace de travail fermé** (décision du 2026-12-14) : on y arrive sur le tableau de bord ; la barre du haut n'a plus d'univers (le nom de l'école ouvre « Mes espaces ») ; elle n'ouvre que l'aperçu de sa page publique et la Consultation (« Trouver un consultant ») ; le fil, les annuaires et l'Emploi se lisent dans l'espace personnel. Plus de « Mes favoris ».
- Menu du compte : « Voir ma page publique », Profil de l'établissement, Statistiques, Consultations, Paramètres, Aide et contact, Se déconnecter. Pas de bouton « Espace pro » en plus.
- `/notifications` et la cloche mènent une école à Paramètres › Notifications de son espace.
