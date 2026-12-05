# Vocabulaire et textes

## Règle d'or
- **Les textes viennent de la maquette, mot pour mot** : titres, boutons, libellés, phrases d'aide, chiffres. On ne reformule pas, on ne raccourcit pas, on n'« améliore » pas.
- Une faute visible dans la maquette ou dans les données : la **signaler**, ne pas la corriger sans accord.
- Un texte qui n'existe pas dans la maquette (message de réussite, erreur, état vide) : court, clair, dans le ton de la maquette, et **proposé** au porteur du projet.

## Ton
- **Français**, **vouvoiement** (« vous »), phrases courtes, mots simples.
- Guillemets français « … », apostrophe typographique ’ dans l'interface, espace insécable avant « : ; ! ? » comme dans la maquette.
- Tout texte visible passe par la traduction (voir [traduction.md](traduction.md)) ; le texte français du fichier JSON est **la copie exacte** du texte de la maquette.

## Mots de la maquette (interface ET code)
| À utiliser | Sens |
|---|---|
| École | l'univers « formation » (menu) |
| Établissement | un IPES, un CFP ou un « Autre » |
| IPES · CFP · Autres | Institut Privé d'Enseignement Supérieur · Centre de Formation Professionnelle · autres établissements |
| Auto-école (« Auto-Écoles » dans les fils d'Ariane de la maquette) | école de conduite |
| **Centre linguistique** · Cours de langue · Créer un cours · Profil du centre | école de langues (2026-12-05) ; niveaux du **CECRL** (A1 à C2) |
| Formation · Filière · Diplôme | cursus · domaine · titre obtenu |
| Préinscription / **Préinscrire maintenant** | demande de place dans une formation |
| Inscription / **S'inscrire maintenant** | demande de place pour un permis (auto-école) ; aussi « Créer un compte » |
| Permis A, B, C, D | catégories de permis |
| Pièces à fournir | documents demandés |
| Favoris / **Ajouter aux favoris** / Mes favoris | éléments gardés par l'utilisateur |
| Avis / **Donner mon avis** | note et commentaire |
| Espace professionnel | gestion de l'établissement |
| Tableau de bord | première page de l'espace pro (c'est le mot de la maquette) |
| Profil de l'établissement · **Profil de l'auto-école** | titre du profil selon le type (jamais « Profil de l'établissement » pour une auto-école) |
| Nom de l'établissement | (inscription d'une école) ; « Raison sociale » pour une entreprise |
| Offre d'emploi · **Postuler maintenant** · **Enregistrer l’offre** | Emploi : annonce d'une entreprise, candidature, favori |
| Candidature · Envoyée · Retenue · Non retenue | dossier envoyé par une personne à une offre |
| Profil professionnel · **« ✓ Profil vérifié »** | profil d'emploi de la personne, validé par YIBOLO |
| **Diplômes / certifications** | toujours ainsi dans l'Emploi (offre, profil, talents, admin) ; « Diplôme » seul pour les formations d'école |
| Talents | profils professionnels validés, vus par les entreprises |
| **Apprentissage** · Places · Coût de l’apprentissage · Payant / Gratuit | offre où l'on apprend un métier dans l'entreprise, souvent payée par l'apprenti (2026-12-05) |
| **Date limite : 22 déc. 2026** (« · plus que 3 jours ») | la fin d'une offre ; jamais « Jusqu’au », trop vague |
| Domaines d'activité · Domaines du poste | la liste de YIBOLO (experts, entreprises, offres, profils) ; plusieurs choix possibles |
| Quitter sans enregistrer ? · Rester sur la page | fenêtre de confirmation d'un formulaire modifié |
| Établissement vérifié · Agréée | badges de confiance |
| Voir les informations · Voir le profil | ouvrir une fiche |

**Menus de l'espace pro (libellés exacts) :** Tableau de bord · Profil de l'établissement · Formations (Gérer les formations, Créer une formation) · Contenus et informations (Contenus & actualités, Documents à télécharger, FAQ (Questions fréquentes)) · Statistiques · Paramètres.

**Statut d'une formation :** aucun : une formation enregistrée est publiée (plus de « Brouillon » depuis le 2026-12-01, plus de « En attente » depuis le 2026-11-27).

**Modes de cours :** Jour · Soir · Jour & Soir (« Cours du jour », « Cours du soir »). Les modes affichés suivent la capture de chaque écran, même s'ils se contredisent.

## Où sont les textes
- Textes de l'interface : `locales/fr.json` et `locales/en.json` à côté de chaque partie de module (voir `traduction.md`).
- Libellés qui viennent des données (noms d'établissements, filières, villes, avis, actualités) : les fausses données (`src/data/fausses-donnees/`), en français, non traduits.
- Une valeur fixe affichée comme libellé (mode de cours, statut, nom d'un permis, rôle) se traduit **à l'affichage** avec une clé construite à partir de la valeur (voir [traduction.md](traduction.md)).

## Formats
- Montants : `fcfa(450000)` → « 450 000 FCFA ». Nombres : `num()`. Notes : `num(4.7)` → « 4,7 ».
- Dates : `formaterDate()` et `dateRelative()` (date-fns, voir [dates-et-nombres.md](dates-et-nombres.md)) ; les dates des données de démo (« 06 oct. 2026 », « Il y a 3 jours ») sont du texte recopié de la maquette, affiché traduit (`demoDate`).
- Plus de `toLocaleString('fr-FR')` dans le code : il ignore la langue choisie.
