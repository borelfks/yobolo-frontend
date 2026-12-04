# L'administration dans le projet

Depuis le 2026-12-02, **l'administration YIBOLO fait partie de ce dépôt** : `src/modules/admin/`, sous l'adresse **`/admin`**. L'ancien dépôt **yibolo-admin** reste seulement comme archive : on n'y travaille plus et on n'y recopie plus rien.

## Un seul code (décision du 2026-12-02)
- **Jamais le même code à deux endroits.** Un élément qui sert au site et à l'admin (ou à deux parties) vit **une seule fois**, dans `src/shared/` (briques, blocs, utilitaires, hooks) ou dans `src/data/` (lectures), et chacun l'importe.
- Avant d'écrire un composant ou une fonction, chercher s'il existe déjà (composants.md, /design-system, `grep`). Une variante (prop) plutôt qu'une copie.
- Deux composants qui portent le même nom mais montrent des choses différentes (ex. le squelette d'une fiche publique et celui d'une fiche de compte de l'admin) ne sont pas des doublons ; deux composants qui font la même chose en sont, même s'ils diffèrent d'une classe.

## Une seule connexion
- L'équipe YIBOLO se connecte par la **connexion des comptes** (`/connexion`, `modules/compte/auth`) : il n'y a pas d'écran ni de dossier de connexion propre à l'admin.
- Un membre de l'équipe est un compte de rôle `administrateur`, avec son champ `equipe` (`MembreEquipe` : rôle `super` ou `admin`, statut, dernière connexion, double authentification, préférences). Seul un membre « Actif » entre ; sa première page est `/admin` (`accueilDuCompte`).
- Comptes de démo : `m.atangana@yibolo.cm` (super administratrice), `p.essomba@yibolo.cm`, `c.fouda@yibolo.cm` (administrateurs), mot de passe `yibolo2026` ; `y.tchoupo@yibolo.cm` est invité et n'entre pas.
- Un compte qui n'est pas de l'équipe sur `/admin` voit « Accès refusé » ; un administrateur sur une page du site est renvoyé à `/admin`.

## Une seule base, un seul jeu de types
- L'admin lit et écrit **les mêmes tables** que le site (`src/data/`), avec les types de `src/shared/types.ts` (section « Administration »).
- Ses décisions **agissent sur le site** :
  - contenu masqué (Modération, Signalements) : une ligne dans `moderations` (`table:id`) ; le site lit ces tables par `useVisibles(table)` et ne l'affiche plus ;
  - compte, établissement ou auto-école suspendu : une ligne dans `statutsComptes` ; la connexion est refusée et l'établissement disparaît des annuaires et de sa fiche (`useEtablissements` / `useAutoEcoles` ; l'admin les voit avec `{ avecSuspendus: true }`) ;
  - signalement traité : `traitement` écrit sur chaque signalement reçu (`signalements`, `signalementsAvis`) ;
  - chaque action est notée au journal de l'équipe par **une seule fonction**, `ajouterAuJournal` (`modules/admin/journal.ts`).
  - profil professionnel validé ou refusé (fiche d'une personne › Profil professionnel, `useValidationProfilPro`) : la personne est prévenue ; validé, ses candidatures portent « Profil vérifié » ; les profils et les entreprises en attente sont dans « À traiter » et sur le compteur « Utilisateurs » ;
  - offre d'emploi masquée (Modération › Offres d'emploi) : elle n'est plus montrée aux personnes (`useVisibles('offres')`).
- Référentiels : Domaines d'activité · Sujets · Formations (la nomenclature secteur › domaine › filière › spécialité › option, en arbre ; un élément désactivé n'est plus proposé à la création d'une formation) · Diplômes · Permis · Emploi (langues tenues par l'admin ; contrats, niveaux, expériences et fonctions fixes, avec leur usage) · Galerie (titres des albums des établissements et des auto-écoles) · Découpage géographique.
- Une auto-école est une école (décision du 2026-12-03) : Utilisateurs › Écoles les réunit (puce « Auto-écoles » ; `/admin/utilisateurs/auto-ecoles` ouvre cette puce), un seul total « Écoles » dans la Vue d'ensemble et les Statistiques.

## Où est quoi
| Quoi | Où |
|---|---|
| Routes | `src/app/routes/admin.tsx` (pages chargées à la demande depuis `modules/admin/pagesAdmin.tsx`) |
| Cadre (menu latéral, menu du compte) | `src/app/layouts/admin/` |
| Parties | `src/modules/admin/<partie>/` : `vue-d-ensemble`, `statistiques`, `utilisateurs`, `moderation`, `signalements`, `assistance`, `referentiels`, `fonctionnalites`, `equipe`, `parametres` |
| Textes | namespaces `admin-…` (`admin-cadre`, `admin-utilisateurs`…), chargés à l'entrée dans `/admin` (`preparerAdmin`, `modules/admin/preparer.ts`) |
| Blocs des pages de gestion | `src/shared/blocs/` : `EntetePage`, `Cartes`, `Barres`, `ChoixPeriode`, `GraphiqueBarres`, `Rangees` (`Pastille`, `Rangee`, `Etape`), `TableauDonnees`, `FiltreDeroulant`, `Formulaire` (`Champ`, `Conseil`, `PiedFormulaire`) |

## Règles
- Les mêmes que le reste du dépôt (design, jetons, traduction, dates, données, accessibilité, vérification).
- Imports en `@/…` ; `./…` seulement pour un fichier du même dossier.
- L'admin peut importer `shared/`, `data/` et `modules/compte/auth` ; le site n'importe jamais `modules/admin`.
