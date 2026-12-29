# Les attentes du porteur du projet

Ce que le porteur du projet a demandé, corrigé ou refusé depuis le début (2026-11-16), rassemblé ici pour ne plus le lui faire répéter. Les décisions datées sont dans [DECISIONS.md](../../docs/DECISIONS.md).

## Comment il parle, ce que ça veut dire
| Il écrit | Ce qu'il attend |
|---|---|
| « dis-moi », « dis-moi juste », « réponds juste », « explique » | **expliquer seulement**, sans toucher au code ; il décide ensuite |
| « dis-moi ce que tu vas faire » | un plan court, puis attendre « vas-y » |
| « vas-y », « fais tout », « continue sans t'arrêter » | faire tout le lot, sans questions, jusqu'au bout |
| « tu es l'expert », « fais ce qui te semble juste », « tu peux mieux faire » | **trancher** la question de design, le dire en une phrase, le faire ; pas de menu d'options |
| « comme sur X », « exactement », « identique » | **au pixel** : même taille, police, couleur, espacement ; mesurer l'original avant de dire « fait » ; un seul composant réutilisé |
| « comme en local » | la **forme** (disposition) de l'écran local, pas forcément son style, sauf s'il le précise |
| « mêmes informations que X » | changer **le texte** seulement, garder la forme et les images |
| « répercute partout », « n'oublie pas l'admin et les autres » | chercher **tous** les endroits concernés : site, espace pro, espace entreprise, compte de la personne, admin, statistiques, référentiels, données de départ, règles |
| « teste tout », « tout doit être cohérent » | rejouer les parcours de **tous les comptes** (personne, IPES, CFP, Autre, auto-école, entreprise validée et en attente, admin) aux deux largeurs ; vérifier que ce que fait l'un se voit chez l'autre |
| « annule », « non ne change pas » | revenir exactement à l'état d'avant, sans garder de morceau |
| « retire ça » | retirer partout : écran, données de départ, textes des deux langues, types, règles |
| « commit », « push » | commiter ; pousser **seulement** s'il dit « push » (voir [git.md](git.md)) |
| « canevas uniquement », « fais les canevas pour ça » | planches seulement ; **aucun** changement dans l'application (voir [canevas.md](canevas.md)) |
| « je confirme X uniquement », « vas-y implémente, j'ai validé » | implémenter **seulement** la partie validée ; le reste attend |
| « 1. attend, 2. attend » (réponse à une liste) | ne pas faire ces points ; les noter « en attente » dans les règles |
| « en cas de bug tu corriges et tu avances » | corriger chaque défaut trouvé pendant une vérification, sans demander, et continuer |
| « vérifie la cohérence », « est-ce que telle chose doit être là » | tester tous les comptes concernés, corriger ce qui est faux, puis **proposer** ce qui manque (sans le faire) |

Il écrit vite, avec des fautes de frappe : lire l'intention, et en cas de vrai doute sur le **sens** (pas sur le style), reformuler en une phrase et demander.

## Ce qu'il veut voir dans l'application
1. **Rien de faux, rien en dur.** Pas de faux chiffres ni de fausses statistiques (« je veux les vraies données ») : tout est calculé ou mesuré à partir de la base. Pas de texte figé identique pour toutes les écoles. Un bloc vide ne s'affiche pas.
2. **Tout est vivant.** Chaque bouton fait vraiment quelque chose ; ce qu'un compte fait se voit chez les autres (école → fiche publique, entreprise → offres, personne → candidatures, admin → site).
3. **Rien ne parle de démonstration** : pas de « (démo) », pas de « Données de test », pas de « Changer de compte de démo », pas de « Simuler… ».
4. **Simple et sobre**, « mais qui parle » : il refuse ce qui est « trop extravagant » (pages d'erreur illustrées, fenêtres chargées) et ce qui est « trop banal » (une notification pour un événement sans intérêt).
5. **Moderne, inspiré d'applications connues**, sans empiler des cartes blanches ; un seul modèle par type d'écran, jamais de mélange de styles (toutes les listes suivent la même liste, toutes les fiches la même fiche).
6. **Chaque page a un rôle** visible tout de suite ; une page sans rôle est un défaut.
7. **Prévu pour beaucoup de données** : filtres à choix multiples, recherche, pagination, textes longs qui passent à la ligne sans déborder (« et si je mets 20 points forts ? »).
8. **Peu de texte** : un encadré court plutôt que deux paragraphes (« c'est trop de texte, mélange ça et rends-le court »).
9. **Cohérent entre les comptes** : ce que l'entreprise publie est exactement ce que la personne voit ; ce que l'école saisit est exactement ce qu'affiche sa fiche ; ce que voit l'admin est tout ce qui a été saisi (documents compris).
10. **Responsive partout** : jamais de défilement horizontal, menus en tiroir sur téléphone, zones de toucher de 40 px.

## Ce qu'il a refusé (ne pas le reproposer)
- Toucher à la **landing** (sauf ses couleurs et sa police, accordées le 2026-11-30).
- Les **frais de formation** (nulle part), les **horaires** d'ouverture d'un établissement (une auto-école les a de nouveau depuis le 2026-12-21, à sa demande : « mets ce qui est sur l'image »), le **registre du commerce (RCCM)** pour les écoles (il reste pour les entreprises).
- La **validation par YIBOLO** des comptes école et des formations ; les **brouillons** de formation ; le bouton « Aperçu » d'une formation.
- La **préinscription**, l'**inscription en auto-école** et **Mon espace** (masqués, code gardé).
- La **comparaison** d'établissements, le « Suivre » d'un expert, le **« Suivre l’entreprise »** (2026-12-29), les **alertes emploi**.
- Les notes par critère, « 4/5 – Très bien », l'encadré « Votre avis sera marqué Vérifié » (les pastilles Étudiants · Anciens étudiants · Entreprises et la mention du profil à côté du nom d'un avis sont revenues à sa demande le 2026-12-21 ; pas de profil « Autre »).
- Les **boutons par notification** (« Marquer comme lue », « Supprimer ») : un clic la marque lue.
- Les écoles et formations **mises en avant sur l'accueil** : l'accueil, ce sont les publications.
- Les outils de développement de TanStack à l'écran.
- Les **emojis** dans les noms.
- Un **onglet ou une liste en plus** quand une file existante suffit (ex. : pas d'onglet « Sites web » dans Assistance : les demandes « Être contacté » vont dans « À traiter »).
- Une **barre latérale** dans « Mes favoris » d'une école. (Le compte de la personne, lui, a depuis le 2026-12-15 le menu à gauche des espaces pro, avec le tiroir « ☰ » sur téléphone, à sa demande.)
- Une **nouvelle façon d'afficher** quand un composant existe déjà (cartes, bandeaux, colonnes inventés pour une maquette).

## Ce qu'il a demandé de garder
- « Répondre » aux avis dans l'aperçu de sa page publique.
- La page **Aide et contact**, même avec la bulle d'aide.
- Le badge « Établissement vérifié », tel quel.
- Le texte « À confirmer » là où il est (ne pas le toucher).

## Méthode qu'il attend
1. **L'application d'abord, le canevas ensuite** : on fait le changement dans l'application, il valide, puis on met le canevas à jour (voir [canevas.md](canevas.md)). **Suspendu depuis le 2026-12-07** : « c'est le canevas jusqu'à nouvel ordre » : on travaille dans le canevas de la Consultation d'abord.
2. **Réutiliser l'existant** : un écran nouveau part des écrans et composants déjà faits ; un composant nouveau seulement s'il manque vraiment.
3. **Un seul code** : jamais la même chose écrite deux fois (site, admin, deux parties).
4. **Vérifier soi-même** avant de dire « fait » : captures, parcours cliqués, tous les comptes (voir [verification.md](verification.md)).
5. **Commiter seul** à chaque étape importante, pousser sur demande.
6. **Signaler** ce qu'on a corrigé en passant (incohérence, défaut, texte devenu faux).
7. **Tenir les documents à jour** : règles, cahier des charges, décisions, à chaque changement de comportement.
