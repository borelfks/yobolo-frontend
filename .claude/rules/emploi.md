# L'univers Emploi

> **Gelé jusqu'à nouvel ordre** (2026-12-08, « ne touche plus emploi jusqu'à nouvel ordre ») : aucun changement de l'Emploi sans nouvelle demande. Dernière demande faite : le 2026-12-15 (types d'offre, page de l'entreprise, page d'une offre et statistiques, d'après les images du client `Pictures/yibolo 2/images 3`).

L'Emploi relie **quatre comptes** et l'**admin** : l'entreprise publie des offres et cherche des talents, la personne remplit son profil professionnel et postule, le consultant postule sans profil professionnel (2026-12-08), l'école lit les offres, l'équipe YIBOLO valide. Tout ce qui est saisi d'un côté se retrouve **à l'identique** de l'autre (décisions du 2026-12-02 au 2026-12-04).

Code : `modules/emploi/candidat/` (namespace `candidat` : offres, Postuler, profil professionnel, candidatures) et `modules/emploi/espace-entreprise/` (namespace `entreprise`) ; listes communes (contrats, tailles, niveaux, expériences, modes de travail) : `common`, clé `emploi`, et `shared/utils/emploi.ts`, `shared/hooks/useLibellesEmploi.ts` ; statuts : `shared/blocs/BadgesEmploi.tsx`.

## Qui fait quoi
| Compte | Dans l'Emploi |
|---|---|
| **Personne physique** | lit les offres, les garde en favori, les partage, **postule** ; remplit son **profil professionnel** ; suit **Mes candidatures** |
| **Consultant** | depuis le 2026-12-14, il postule **depuis son espace personnel**, comme toute personne ; l'espace consultant n'ouvre plus l'Emploi. Avant (décision du 2026-12-08) : lit les offres, les partage, **postule sans profil professionnel** (vérifié par YIBOLO : « Profil vérifié » et son titre professionnel sur la candidature) ; suit **Mes candidatures** ; garde des offres en favori ; « Mon espace emploi » (candidatures, offres enregistrées) ; pas de « Votre profil et cette offre » ; « Profil vérifié » suit sa vérification par YIBOLO (`useCandidatureVerifiee`) |
| **École** (IPES, CFP, Autre, auto-école) | depuis le 2026-12-14, l'espace de l'école n'ouvre plus l'Emploi (la personne lit les offres dans son espace personnel). Avant : **lit** les offres (liste et fiche), les **partage**, les garde en favori (« Mes favoris » de son espace pro) ; **ne postule pas** (« Seuls les personnes et les consultants peuvent postuler aux offres. ») ; pas de « Votre profil et cette offre » ; ses vues ne comptent pas pour l'entreprise ; candidatures et profil professionnel : « Bientôt » (`GardeEmploi ecoles`) |
| **Entreprise** | son espace (`/pro/entreprise`, espace de travail) ; publie les offres, reçoit les candidatures, cherche des talents ; sa **page publique** (`/emploi/entreprises/:id`) |
| **Admin** | valide les **entreprises** et les **profils professionnels**, modère les offres, voit les statistiques de l'Emploi |

## L'entreprise
1. **Créer une entreprise** (depuis son compte de personne, « Créer un espace », décision du 2026-12-14) : Infos (raison sociale, sigle, **un ou plusieurs domaines d'activité**, taille, responsable, téléphone, e-mail, siège) → Documents (**RCCM** : numéro, date, extrait ; NIU et son certificat). Elle est enregistrée **« En attente »** et entre dans son espace.
2. **Validée par l'admin** (Utilisateurs › Entreprises › sa fiche : Valider, ou Refuser avec un motif) ; elle est prévenue (cloche). Tant qu'elle n'est pas validée, elle complète son profil mais **ne publie pas** (bandeau, bouton désactivé) et ne voit pas les coordonnées des talents.
3. **Espace** (`entrepriseNav`) : Tableau de bord · Profil de l'entreprise (Informations générales, Coordonnées avec position GPS et deux numéros comme une école, Documents en lecture ; logo et **bannière**) · Offres d'emploi (une seule rubrique, sans sous-liens depuis le 2026-12-15 : la liste a son bouton « Publier une offre ») · Candidatures · Talents · Statistiques · Paramètres (ceux de l'espace pro, un seul code : `useOrganisation` ; pas d'onglet Préférences). Sans site web : « Vous n’avez pas encore de site web ? », comme une école.
4. Sa **bannière** s'affiche en haut de ses offres, de son tableau de bord, de son profil, de sa page publique et de sa fiche dans l'admin.
5. **Sa page publique** (`/emploi/entreprises/:id`, `EntrepriseEmploi`, image du client « Énergie Verte Cameroun », 2026-12-15) : bannière, logo, nom, taille et année de création, « Entreprise vérifiée », domaines, ville ; « Voir les offres » et « Partager » ; À propos, Domaines d’activité, Localisation (adresse, site web), « Pourquoi nous rejoindre » (avantages) ; **Offres en cours** (celles que voient les candidats), filtrées par type (Toutes · Emploi · Stage · Contrat d’apprentissage, `?type=`), en cartes (`CarteOffreEntreprise`) ; « Les entreprises de YIBOLO sont vérifiées avant publication. ». On y arrive par le logo et le nom en tête d'une offre, « Voir l’entreprise et ses offres » (colonne de l'offre) et le nom de l'entreprise dans la liste des offres. Une entreprise non validée ou suspendue : « Page introuvable ». L'entreprise voit **l'aperçu** de la sienne (bandeau « Aperçu de votre page publique », sans « Partager ») depuis l'en-tête du menu du compte (« Voir ma page publique ») et son Profil. Ses vues sont **mesurées** (`vueEntreprise`, celles des personnes) et comptées dans Statistiques (« Vues de votre page »).
6. **La page d'une offre** dans son espace (`/pro/entreprise/offres/:id`, `OffreEntreprise`, image du client « Technicien·ne de maintenance industrielle », 2026-12-15) : le titre de l'offre dans « Gérer les offres » y mène (et « … › Voir le détail ») ; son type, son état, lieu, publication et date limite ; **Modifier**, **Fermer l’offre** / **Rouvrir l’offre**, « … » (voir l'offre telle qu'elle apparaît aux candidats, en pleine page ; Dupliquer ; Supprimer) ; chiffres (vues de l'offre, candidatures reçues, nouvelles, candidats retenus) ; **courbe des candidatures depuis la publication** (cumul par jour, par semaine au-delà de 45 jours) ; **répartition** (nouvelles, retenues, refusées) ; **compétences les plus fréquentes** dans les profils professionnels des candidats ; puis **ses candidatures** (la liste de « Candidatures », sans filtre d'offre : dossier, Retenir, Refuser). Calculs : `entrepriseStatistiques.ts` ; actions communes avec la liste : `useActionsOffre`, `ConfirmerSuppressionOffre` ; liste : `ListeCandidatures`.
7. **Tableau de bord** : en plus, « Candidatures reçues — 30 derniers jours » (une courbe, jour par jour) et l'**entonnoir de recrutement** (candidatures reçues, dossiers examinés : une décision prise, candidats retenus).

## L'offre
1. **Trois types d'offre** (images du client, 2026-12-15) : **Emploi**, **Stage**, **Contrat d’apprentissage** (`TypeContrat`, `CONTRATS`, icônes `ICONE_CONTRAT`) ; plus de CDI, CDD, alternance ni freelance. Le type se choisit en **cartes** en haut de « Publier une offre » (« Quel type d’opportunité souhaitez-vous proposer ? »). Champs : intitulé, nombre de postes, type d'offre (durée en mois pour un stage ou un apprentissage), mode de travail, lieu (siège par défaut), salaire (facultatif : vide, il ne s'affiche pas), **domaines du poste** (un ou plusieurs, parmi **tous** les domaines de YIBOLO, le premier de l'entreprise par défaut), description, missions, niveau d'études, expérience, compétences, **langues** (le **français et l'anglais seulement** ; toutes les langues de l'admin pour un apprentissage, demande du 2026-12-05), **diplômes / certifications souhaités**, **permis**, **avantages** (repris du profil), date limite, pièces demandées (CV toujours, lettre de motivation, diplômes).
2. **Publiée tout de suite** ; fermée par l'entreprise ou **seule à sa date limite** ; on la modifie, la duplique (`?copie=`), la rouvre, la supprime.
3. **Une seule page** pour la lire (`/emploi/offres/:id`) : les détails puis « Profil recherché » ; plus d'onglets (l'ancienne adresse `…/profil` ramène à l'offre). La personne voit **exactement** ce que l'entreprise a saisi.
4. Actions sur la fiche : « Postuler maintenant » (personne), le cœur, « Partager » (tous). Sur téléphone : dans la **barre fixée en bas** (`BarreActionMobile`).
5. « Votre profil et cette offre » (personne seulement) : poste, domaine, niveau, expérience, compétences, langues comparés au profil professionnel.
6. Les **vues** d'une offre sont mesurées (`vueOffre`), seulement celles des personnes.
7. Liste des offres (`/emploi`) : même gabarit que les listes d'écoles (pilules des types d'offre : « Emplois », « Stages », « Contrats d’apprentissage », recherche, filtres dont le domaine, tri), filtres dans l'adresse.
8. **Liste en lignes** (`VignetteOffre`, 2026-12-05, inspirée d'une maquette de site d'emploi) : logo, poste, entreprise avec sa coche (validée par YIBOLO) et domaines ; salaire à droite **seulement s'il est saisi** (pas de « Salaire à négocier ») ; lieu, contrat, niveau, « Publiée il y a… » ; compétences en étiquettes (4, puis « +N ») et, à droite, la **date limite** dite clairement (« Date limite : 22 déc. 2026 » ; en ambre quand elle approche, avec les jours qui restent : « · plus que 3 jours », « Date limite : aujourd’hui » ; jamais « Jusqu’au », trop vague), avec « Candidature envoyée ✓ » si la personne a postulé ; **pas de bouton « Postuler » sur la ligne** (refusé le 2026-12-05) : on postule depuis l'offre. À droite (personne, ordinateur) : **« Mon espace emploi »** (`EspaceEmploi` : profil professionnel et son état, candidatures et offres enregistrées avec leur nombre ; « Faites-vous trouver » tant que le profil n'est pas validé). Pas de bannière, pas de filtres en colonne, pas de chiffres « En chiffres », pas d'alertes.

## L'apprentissage (demande du 2026-12-05)
Un **type d'offre** de l'entreprise (« Contrat d’apprentissage »), à côté d'Emploi et de Stage : quelqu'un apprend un métier dans l'entreprise (atelier, boutique, garage…), souvent en **payant**.
1. **Formulaire** (la carte « Contrat d’apprentissage ») : nombre de **places** (`postes`), **durée** (mois), lieu de l'apprentissage, **coût pour l'apprenti** (`financement` : Payant, avec le coût en FCFA **pour toute la formation ou par mois**, ou Gratuit) ; **pas de rémunération** ni de salaire (retirée le 2026-12-05), **début** (facultatif, `dateDebut`), présentation, **ce que l'apprenti apprendra** (`missions`), **ce qu'il obtient à la fin** (`certification`), avantages, niveau d'études, **âge minimum** (`ageMin`), **matériel à apporter** (`materiel`) ; **pas d'expérience** demandée (enregistrée « débutant ») ; **CV facultatif**.
2. **Liste et fiche** : puce « Apprentissage » ; le coût à la place du salaire, **en ambre** (« 150 000 FCFA la formation », « 25 000 FCFA / mois ») pour ne pas le confondre avec un salaire (vert), « Gratuit » en bleu ; « Début le … » ; fiche : Places, Coût de l'apprentissage, Lieu de l'apprentissage, Début, « Ce que vous apprendrez », « À la fin de l'apprentissage », « Matériel à apporter », âge minimum dans le profil recherché.
3. **Postuler** : la même fenêtre ; le CV y est facultatif. Un salaire n'est jamais tiré d'un coût (tri « Meilleur salaire », filtre « Salaire indiqué »).
4. **Partout** : la personne peut chercher un apprentissage (contrats du profil professionnel), l'école lit ces offres, l'entreprise les gère (filtre par contrat), l'admin les modère et voit leur usage (Référentiels › Emploi). Libellés et argent : `useLibellesEmploi` (`contrat`, `argent`), `estApprentissage`, `cvFacultatif` (`shared/utils/emploi.ts`).
5. Pas dans l'univers **Métiers** (pas encore commencé) : on pourra l'y déplacer plus tard.

## Le profil professionnel (personne)
1. `/profil-professionnel`, **deux onglets** : « Poste recherché » (**un ou plusieurs métiers, domaines et spécialités** : `metiers`, `domaines`, `specialites` ; contrats, disponibilité, villes, mode de travail, salaire) et « Parcours, diplômes et CV » (niveau, années d'expérience, diplômes / certifications, expériences avec une description, compétences, langues avec niveau, CV).
2. Toujours « **Diplômes / certifications** », plusieurs possibles ; chacun a son **document**, vu **seulement par YIBOLO** (jamais par l'entreprise, qui voit le nom).
3. **Validé par l'admin** avant d'être vu des entreprises : envoyé « En attente », validé ou refusé (motif) ; la personne est prévenue. Un changement de **métier, de diplôme ou de CV** le renvoie en vérification.
4. En haut, **un seul encadré court** : l'état du profil (vide, en attente, validé, refusé) et sa visibilité (vu par les entreprises, qui peuvent proposer un poste, ou caché), avec « Gérer la visibilité » (Paramètres › Emploi).
5. Les ajouts du parcours restent en attente jusqu'à « Enregistrer » ; quitter avec des modifications demande confirmation (voir [ergonomie.md](ergonomie.md)).
6. Le **CV du profil** est vu par YIBOLO et par les entreprises (fiche du talent) ; il n'est **pas** joint aux candidatures.

## Postuler
1. Fenêtre « Postuler » (**pleine page sur téléphone**). La personne **joint elle-même son CV à chaque candidature** : jamais prérempli depuis le profil (décision du 2026-12-04) ; plus les pièces que demande l'offre.
2. Sans profil validé : d'abord une fenêtre (« Compléter mon profil » ou « Continuer ma candidature ») ; on peut postuler sans profil vérifié.
3. Avec un profil validé, la candidature porte la mention **« ✓ Profil vérifié »** chez l'entreprise.
4. Petite mention : « Une fois envoyée, votre candidature ne peut plus être modifiée. »
5. L'entreprise est prévenue (cloche). **Pas d'alertes emploi.**

## Les candidatures
- **Personne et consultant** (`/candidatures`) : Envoyée, Retenue, Non retenue (avec le motif) ; une candidature en cours peut être **retirée** (l'entreprise ne la voit plus ; on peut repostuler tant que l'offre est en ligne).
- **Entreprise** : Toutes · Nouvelles · Retenues · Refusées, puce « Profils vérifiés », tri « Vérifiés d’abord », filtre par offre (`?offre=`) ; dossier (profil professionnel, correspondance, message, pièces jointes ; jamais les documents des diplômes) ; Retenir · Refuser (motif) · « Annuler la décision » ; le candidat est prévenu.

## Les talents (entreprise)
- Profils **validés et visibles** seulement. Liste : Tous · Disponibles · À l'écoute, recherche (nom, métier, compétence), filtres (domaine, niveau, expérience, contrat, région, ville, permis), tri.
- Fiche : Aperçu · Parcours · Avis ; avis des entreprises sur un talent (`avisTalents`) ; CV à télécharger ; **« Contacter » (coordonnées) seulement pour une entreprise validée**.
- Le talent montre **tout** ce que la personne a saisi (métiers, domaines, spécialités, parcours…).

## Paramètres › Emploi (personne)
Profil visible ou caché, salaire, âge et nationalité affichés, WhatsApp (`visibilite` du profil).

## Dans l'admin
- Utilisateurs › fiche d'une personne : onglets **Profil professionnel** (documents à ouvrir, Valider / Refuser avec motif) et **Candidatures**.
- Utilisateurs › Entreprises et leur fiche (Informations, Documents, Offres, Candidatures, Historique ; Valider / Refuser, Suspendre).
- Profils et entreprises en attente : « À traiter » de la Vue d'ensemble et compteur rouge sur « Utilisateurs ».
- Modération › Offres d'emploi (masquer, rétablir, supprimer) : une offre masquée n'est plus montrée (`useVisibles('offres')`).
- Statistiques › Emploi ; Référentiels › Emploi (langues tenues par l'admin, listes fixes avec leur usage) et Domaines d'activité (nombre d'entreprises, d'offres et de profils par domaine).

## Tables
`entreprises`, `offres`, `candidatures`, `profilsPro`, `avisTalents`, `languesEmploi`, `domainesExpertise` (domaines d'activité), `evenements` (`vueOffre`, `vueEntreprise`), `notificationsCompte`.

## À ne pas faire
- Pas d'alertes emploi, pas de candidature modifiable après l'envoi.
- Pas de CV repris du profil dans « Postuler ».
- Pas de « Postuler » pour une école ni pour une entreprise.
