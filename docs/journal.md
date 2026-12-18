# Journal de sprint 0

## Bloc 2 — lundi 24 août
- **Présences** : Junior, Delavie, Glodie, Yanis.
- **Avancé** : vision.md complété, conception.md complété
- **Blocage** : on hésitait sur le rôle de salle.
- **Décisions** : création d'une entité salle qui sera attribuée à un événement.

## Bloc 3 — jeudi 27 août
- **Présences** : Junior, Delavie, Glodie, Yanis.
- **Avancé** : point de contrôle 1 validé, equipe.md complété
- **Blocage** : recherche sur les conventions de nommage des branches et des messages de commit.
- **Décisions** :
  - Adoption de la convention Conventional Commits pour les messages de commit (`feat`, `fix`, `chore`, `test`, `docs`, `refactor`).
  - Adoption de la convention `type/numero-issue-description-courte` pour le nommage des branches.
  - Branches protégées : `main` (production) et `develop` (intégration) — aucun push direct autorisé.
  - Règle 1 issue = 1 branche = 1 PR établie pour toute l'équipe.
  - Minimum 1 approbation requise avant tout merge sur `develop`, l'auteur ne peut pas approuver sa propre PR.
  - Suppression de la branche après chaque merge.
  - Configuration du projet GitHub Projects avec les colonnes : Backlog, En cours, En révision, Terminé.
  - Labels retenus : `feature`, `bug`, `chore`, `blocked`, `auth`, `ui`, `realtime`, `booking`, `devops`.

## Bloc 4 — Jeudi 3 septembre
- **Présences** : Junior, Delavie, Glodie, Yanis.
- **Avancé** : backlog révisé (subdivision des récits à 5 et 8 points), maquettes validées, schéma de la base de données complété.
- **Blocage** :
  - Désaccord sur la plateforme par laquelle commencer (mobile ou web).
  - Désaccord sur la séparation du nouveau backlog par domaine technique (front-end / back-end distincts dans le tableau Kanban).
- **Décisions** :
  - Développement de deux clients : une application mobile (React Native) et une application web (React).
  - On commence par le mobile.
  - La séparation front-end/back-end dans le Kanban est désapprouvée — chaque équipier prend une tâche entière (front + back) plutôt que de se spécialiser par couche technique.

# Journal de sprint 1

## Lundi 21 septembre
- **Présences** : Junior, Delavie, Glodie, Yanis.
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - #4 — Voir la liste des événements à venir, par Yanis (PR #43, frontend).
    - #2 — Créer une salle, par Yanis : création avec génération des sièges (PR #1, backend) ; la page de création de salle est déjà dans `main` côté frontend, avec son correctif de saisie (lettres refusées dans les champs de rangées et de colonnes, PR #47).
    - #3 et #29 — Créer un événement et lui attribuer une salle existante, par Junior (PR #44 frontend, PR #2 backend) : formulaire avec affiche (fichier ou lien), le fichier étant envoyé vers Supabase Storage.
  - En révision (branches poussées, en attente de fusion) :
    - #3 et #29 (suite), par Junior — tarif de la place et image aléatoire par défaut quand aucune affiche n'est fournie (`feature/3-creer-evenement-attribuer-salle`, backend et frontend).
    - #5 — Afficher le plan de salle avec l'état des sièges, par Delavie (`feature/5-plan-salle`, backend et frontend).
    - #1 — Créer un compte, par Glodie : page d'inscription avec validation de l'email et du mot de passe (`feature/1-créer-un-compte`, frontend seulement pour l'instant).
- **Blocage** :
  - Le schéma initial ne prévoyait ni affiche ni tarif pour un événement (le tarif figure pourtant dans la maquette du formulaire de création).
  - Tant que les migrations Prisma n'étaient pas appliquées à la base Supabase partagée, la création d'un événement échouait (colonne inexistante).
- **Décisions** :
  - Modifications de la base de données (migrations Prisma) :
    - `Evenement.afficheUrl` (texte, facultatif) : la base ne garde que l'adresse de l'affiche ; un fichier choisi est envoyé sur Supabase Storage (bucket public `affiches`), un lien est enregistré tel quel.
    - `Evenement.tarif` (`Decimal(8,2)`, tarif unique de la place en $ CAD) : obligatoire à la création (0 si gratuit) ; les événements existants gardent un tarif vide.
    - La fonctionnalité brouillon (statut, salle et date facultatives) a été envisagée puis abandonnée : seul le tarif est conservé.
  - Une seule application Expo (React Native, avec le web via react-native-web) qui tourne sur toutes les plateformes (web, iOS et Android), au lieu de deux clients séparés (React Native puis React web). Cette décision remplace celle du bloc 4.

## Lundi 28 septembre
- **Présences** : Glodie, Junior, Yanis.
- **Avancé** :
  - Déploiement de toute l'application avec Docker (Junior, backend PR #15 et frontend PR #61) : `docker compose up` démarre la base de données, le backend et le frontend en une seule commande depuis un clone neuf, avec migrations Prisma et comptes de démonstration (un par rôle) créés automatiquement au démarrage.
  - Yanis a corrigé plusieurs problèmes rencontrés en testant ce déploiement (`docker-compose.yml`, construction de l'image), redirigé l'utilisateur vers la page de connexion après la création d'un compte (bug trouvé en testant le parcours complet), et fusionné dans `main` l'ensemble des PR prêtes de la journée (#15, #16, #56, #61, #62, #63, #64, #65).
  - #6, #26, #27 — Réserver un ou plusieurs sièges et garantir l'unicité en base, par Junior : ajout d'une étape « Confirmer » avant l'enregistrement (auparavant, aucun écran ni endpoint ne confirmait la réservation, qui restait bloquée 15 minutes sans jamais s'afficher comme réservée).
  - Barre de navigation adaptée au rôle (spectateur / organisateur), par Junior : onglets « Salles » et « Mes événements » avec bouton de création, affichage corrigé sur mobile (libellés coupés), et protection empêchant un retour arrière vers la page de connexion une fois authentifié.
- **Blocage** :
  - En testant l'application déployée, plusieurs bugs ont été détectés et corrigés dans la journée :
    - Un siège en sélection non expiré s'affichait à tort comme réservé (plutôt que bloqué) dans le plan de salle — corrigé par Delavie (#30).
    - D'anciennes réservations en sélection jamais confirmées bloquaient définitivement un siège que le plan affichait pourtant comme libre — corrigé par Junior.
    - Le formulaire de création d'événement avait cessé de charger les salles disponibles (appel à l'API sans le jeton d'authentification désormais requis) — corrigé par Junior.
    - Après la création d'un compte, l'utilisateur n'était pas redirigé vers la connexion — corrigé par Yanis.
- **Décisions** :
  - Passage des deux dépôts (Seats-Backend et Seats-Frontend) en visibilité publique, pour que `docker compose` puisse construire l'image du backend depuis son URL GitHub sans authentification — exigé par la grille d'évaluation (un correcteur qui n'a que Docker installé).
  - Pas de tag `alpha-v1` pour le point de contrôle du jour : seule une application fonctionnelle via Docker était exigée, le tag reste pour la remise finale du sprint.

## Mercredi 30 septembre
- **Présences** : Delavie, Glodie, Junior, Yanis.
- **Avancé** :
  - #30 — Empêcher la sélection d'un siège déjà réservé, par Delavie (backend PR #17, mergée) : le plan de salle compte désormais les réservations « en_selection » non expirées comme sièges indisponibles, pas seulement celles confirmées.
  - #7 — Voir mes réservations, par Glodie (backend PR #18, frontend PR #70) : écran des billets, regroupés par événement et par statut (à venir, terminé, annulé), avec l'affiche de l'événement.
  - #26 — Refuser une réservation si un siège a été pris entretemps, par Glodie (backend PR #19, frontend PR #71).
- **Décisions** :
  - Clarification du périmètre entre #26 et #30, qui concernent tous deux un conflit sur un siège mais à des moments différents : #26 agit **au moment de la confirmation** (le siège visé vient d'être pris juste avant que la réservation ne soit enregistrée, la contrainte unique en base le détecte) ; #30 agit **pendant la sélection**, en empêchant de choisir un siège déjà pris par quelqu'un d'autre avant même de tenter de réserver.

## Jeudi 1er octobre
- **Présences** : Delavie, Glodie, Junior, Yanis.
- **Avancé** :
  - Yanis a testé et revu les PR entrantes avant leur fusion (frontend #66, #67, #72 à #76, #78 à #81, #83 ; backend #21, #22), corrigé les fins de ligne du script de démarrage du backend pour qu'il démarre sous Docker depuis un clone Windows (backend PR #20, `.gitattributes`), et rempli `04-sprints.md` (responsables des récits et bilan du sprint).
  - Glodie a corrigé des bugs de connexion et de réservation : l'onglet affiche « Se connecter » au lieu du profil quand on est déconnecté (PR #73), le formulaire de connexion se soumet avec la touche Entrée (PR #76), et le bouton « Réserver à nouveau » est caché pour un événement terminé (PR #81). Il a aussi mis à jour `03-conception.md`.
  - #82 — Masquer les événements passés et refuser leur réservation, par Junior (backend PR #22, frontend PR #83) : la liste ne montre plus que les événements à venir, le serveur refuse la réservation d'un événement passé, et la page d'un événement terminé l'indique.
  - Junior a aussi corrigé le rafraîchissement de la liste des événements après une création (PR #74), simplifié le démarrage Docker à un seul dépôt (PR #75), ramené dans `main` les correctifs de la barre d'onglets (PR #80) et rédigé le compte rendu de la rétrospective (PR #79).
  - Delavie a protégé les routes réservées aux organisateurs (backend PR #21, frontend PR #77), rédigé le README du backend (PR #21), et rempli `05-equipe.md` et `06-risques.md` (PR #78).
  - Rétrospective du sprint 1 tenue en fin de bloc (`docs/retrospectives/sprint-1.md`).
- **Décisions** :
  - Un seul dépôt à cloner, le frontend : `compose.yml` construit l'image du backend directement depuis l'URL GitHub de Seats-Backend, plutôt que d'exiger deux dépôts clonés côte à côte. La commande qui remplaçait `docker-entrypoint.sh` est retirée, pour que les comptes de démonstration soient bien créés.
  - Ajout de l'issue #82 : une requête directe à l'API (par exemple avec `curl`) permettait de réserver un événement terminé. Masquer le bouton ne suffit pas, la validation doit se faire côté serveur.

## Lundi 26 octobre
- **Avancé** :
  - Relecture des exigences de la bêta (point de contrôle 2) : la connexion GitHub (OAuth 2) est exigée et n'existait pas. Création du récit #101 (5 points), ajouté au sprint 2.
  - #101 — Se connecter avec GitHub, par Junior (backend PR #34, frontend PR #119) : routes `/api/auth/github` et `/github/callback`, bouton « Continuer avec GitHub », page de retour `/connexion-externe`, migration (`motDePasse` facultatif, `githubId`).
  - Le `compose.yml` construisait encore le backend du tag `alpha-v1` : il pointe maintenant sur `main`, pour qu'un clone neuf démarre la version à jour.
  - Création des tickets de documentation du sprint 2 (#110 à #113).
  - #114 — Se connecter avec Google et Microsoft (OpenID Connect), commencé (backend PR #35, frontend PR #120) : routes génériques, table `IdentiteExterne`, boutons activés selon les fournisseurs configurés. Pages de confidentialité et de conditions d'utilisation (PR #117), exigées par Google.
- **Décisions** :
  - L'inscription par mot de passe est retirée : un compte se crée en se connectant avec GitHub, avec le rôle `spectateur`. Les comptes de démonstration sont conservés, car ils sont le seul moyen de tester les rôles organisateur et administrateur (décision 7 de `03-conception.md`).
  - Un compte existant n'est relié à GitHub que par un courriel **vérifié** par GitHub, pour qu'on ne puisse pas prendre le contrôle d'un compte de démonstration avec une adresse non vérifiée.
  - Apple est écarté de #114 (compte payant, HTTPS obligatoire, pas de `localhost`) ; Google et Microsoft passent par OpenID Connect (décision 8).
  - **Retour en arrière, le soir même** : sans inscription, un utilisateur ne pouvait plus devenir organisateur (connexion externe = `spectateur`). L'inscription par courriel et mot de passe est remise, avec le choix du rôle, et propose aussi « Continuer avec GitHub / Google / Microsoft » (décision 7 révisée). Ticket #121 créé pour qu'un administrateur puisse changer le rôle d'un compte externe.
  - Le tarif n'est plus affiché sur les cartes de l'onglet Événements ; les prix restent sur le plan de salle et dans les vues organisateur et administrateur.

## Jeudi 29 octobre
- **Présences** : Delavie, Glodie, Junior, Yanis.
- **Avancé** :
  - #34 — Afficher les sections par couleur sur le plan de salle, par Yanis (PR #128, fusionnée) : chaque siège est encadré de la couleur de sa section, avec une légende sous le plan.
  - Delavie a mis à jour `03-conception.md` pour le sprint 2 (#113, PR #127), compté #36 dans le bilan du sprint 2 (PR #126) et fermé #110 (rétrospective du sprint 2, rédigée les 26 et 28 octobre).
  - #19 — Accéder à l'application déployée sur un serveur public, par Junior (PR #130 et #131) : Blueprint Render (`render.yaml`) et procédure `docs/07-deploiement.md` ; le backend est en ligne sur Render avec la base Supabase. La construction du frontend dépassait la mémoire de l'offre gratuite : limitée à un seul worker Metro (PR #131).
  - Junior a aussi corrigé la redirection après la création d'un événement : l'organisateur revient sur « Mes événements » (PR #129), ajouté le lint à la CI du backend (backend PR #40) et retiré du README la description d'origine (films et projections), signalée à la revue du sprint 1.
  - Glodie a fermé #32 et #35 sur le tableau.
- **Décisions** : aucune.

# Journal de sprint 3

## Lundi 2 novembre
- **Rencontre** : en ligne.
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Début du sprint 3.
  - Choix des premières issues, avant la décision ci-dessous : #15, #18 et #20 pour Delavie ; #16, #17, #21 et #22 pour Glodie.
- **Décisions** :
  - Rappel de la règle d'une issue à la fois, pour éviter d'accumuler du travail à moitié fait et parce que les issues restantes dépendent de celles choisies.

## Jeudi 5 novembre
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - #15 — Vue globale des organisateurs, par Delavie (backend PR #43, frontend PR #140 et #141).
  - En révision :
    - #20 — Suspendre un compte, par Delavie (backend PR #46, frontend PR #149).
    - #37 — Compte à rebours et expiration de la sélection, par Junior (backend PR #44, frontend PR #142).
    - Message à l'expiration de la sélection, par Glodie (backend PR #47, frontend PR #148).
    - Défilement du plan d'une grande salle, par Delavie (frontend PR #144).
    - Planification du sprint 3 dans `04-sprints.md`, par Junior (PR #143).
  - Yanis a pris #21 — Filtrer les événements par date ou lieu.
- **Blocage** :
  - Les PR #142 et #148 touchent toutes deux au message d'expiration de #37 : fusionnées ensemble, un test de #142 échoue. Il reste à décider laquelle garder.
  - En testant #15 dans le navigateur, la fiche d'un organisateur (`/admin/organisateurs/:id`) s'affiche blanche, alors que l'API répond correctement. À corriger.
- **Décisions** :
  - Retirer des dépôts les fichiers de configuration des assistants de code (`.claude`, `.cursor`, `.devin`, `.agents`, `skills-lock.json`, `AGENTS.md`) et les ignorer dans Git : ils peuvent causer de petites incohérences chez les autres membres et, sur un dépôt public, faire fuiter certaines informations.

## Lundi 9 novembre
- **Rencontre** : en ligne seulement ; pas de rencontre en classe à cause de la grève.
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - #39 — Resynchroniser l'affichage du client dont la confirmation échoue, par Junior (frontend PR #155).
    - #21 — Filtrer les événements par date ou par salle, par Yanis (frontend PR #157).
    - Message au clic sur un siège en cours de sélection par un autre spectateur, par Glodie (frontend PR #156).
    - Planification du sprint 3 dans `04-sprints.md`, par Junior (PR #143).
  - En révision :
    - #41 — Bloquer la connexion d'un compte suspendu, par Delavie (backend PR #48, frontend PR #154) : changements demandés sur la PR backend.
    - #37 — Compte à rebours et expiration de la sélection, par Glodie (backend PR #47, frontend PR #148) : changements demandés.
- **Blocage** :
  - Backend PR #48 : un compte de démonstration suspendu reste bloqué même après un redémarrage, car le seed ne remet pas son statut à `actif`. Le mot de passe administrateur de démonstration étant public, n'importe qui pourrait bloquer en ligne les comptes utilisés à la correction.
  - Backend PR #47 : son second commit annule le premier, elle ne change donc plus rien ; il manque encore l'envoi du délai au client et le refus d'une confirmation arrivée après l'expiration.
- **Décisions** :
  - Le samedi 7 novembre, entre deux blocs, #37 est passé de Junior à Glodie : Glodie avait déjà commencé le même récit avec les PR #47 et #148, et un seul responsable évite le travail en double et les conflits entre PR. Les PR de Junior sur ce récit (backend #44, frontend #142) ont été fermées sans fusion.

## Jeudi 12 novembre
- **Rencontre** : en ligne seulement ; pas de rencontre en classe, la grève se poursuit.
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** : aucune avancée particulière (état à 20 h 15).
- **Blocage** : aucun.
- **Décisions** : aucune.

## Jeudi 19 novembre
- **Rencontre** : en classe.
- **Présences** : Junior, Delavie, Glodie (Yanis absent, un peu souffrant).
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - #41 — Bloquer la connexion d'un compte suspendu, par Delavie (backend PR #48, frontend PR #154), fusionné le soir du 12 novembre, après l'entrée précédente.
  - En révision :
    - #37 — Compte à rebours et expiration de la sélection, par Glodie (backend PR #47, frontend PR #148) : changements demandés sur la PR frontend. #37 avait été fermée le 12 novembre sans fusion ; elle a été rouverte.
    - #163 — Plafonner la sélection d'un spectateur à 3 minutes, par Junior (backend PR #49, frontend PR #165).
    - #40 — Indicateur de connexion perdue/rétablie et blocage des actions, par Glodie (frontend PR #161). L'issue a été fermée avant la fusion de la PR.
    - Correction de l'inscription, qui appelait le serveur du frontend au lieu de l'API quand `EXPO_PUBLIC_API_URL` est vide (image Docker), par Delavie (frontend PR #160).
  - #37 a été découpée en trois issues : #162 (délai commun relancé à chaque siège) et #164 (refuser une confirmation arrivée après l'expiration), confiées à Glodie, et #163 (plafond de 3 minutes), prise par Junior.
  - Junior a fermé #18 — Resynchroniser mon affichage après une coupure de connexion.
- **Blocage** :
  - #37 ne reflétait pas assez bien la réalité de la tâche : elle était beaucoup plus complexe qu'elle n'y paraissait, car plusieurs fonctionnalités implicites n'avaient pas été clairement dites (délai commun à toute la sélection, libération groupée, plafond, refus serveur d'une confirmation après expiration). Les clarifier dans d'autres issues (#162, #163, #164) allège le poids de #37 et assure qu'aucune fonctionnalité n'est ratée.
  - Frontend PR #148 : à l'essai, le compte à rebours suivait seulement le premier siège, les sièges expiraient un par un et le compteur reprenait juste après le message d'expiration. La branche était aussi en conflit avec `main`.
- **Décisions** :
  - #37 : un minuteur global de 3 minutes plafonne la sélection d'un spectateur, pour qu'il ne puisse pas garder des sièges indéfiniment en en sélectionnant un nouveau avant chaque expiration. Si ce plafond est atteint, un message s'affiche à l'écran.

## Lundi 23 novembre
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - Correction de l'inscription, qui appelait le serveur du frontend au lieu de l'API quand `EXPO_PUBLIC_API_URL` est vide (image Docker), par Delavie (frontend PR #160), fusionnée le 22 novembre après l'approbation de Junior.
    - Journal du jeudi 19 novembre, par Junior (frontend PR #166).
  - En révision :
    - #37 et #162 — Compte à rebours et délai commun à toute la sélection, par Glodie (backend PR #47, frontend PR #148). Glodie a corrigé le 23 novembre le minuteur orphelin (backend) et le message au singulier (frontend). La PR frontend a ensuite été approuvée ; la PR backend a encore des changements demandés.
    - #163 — Plafonner la sélection d'un spectateur à 3 minutes, par Junior (backend PR #49, frontend PR #165). Glodie l'a testée et commentée : le plafond fonctionne, mais les branches partent d'avant #37. Junior a fusionné la branche de #37 dans celle de #163, dans les deux dépôts.
    - #40 — Indicateur de connexion perdue/rétablie et blocage des actions, par Glodie (frontend PR #161) : changements demandés.
- **Blocage** :
  - Les issues ajoutées la dernière fois (#162 à #164) repartaient du travail de #37, encore en révision (frontend PR #148, backend PR #47). Ça cause actuellement des erreurs, entre autres des conflits de fusion entre ces branches et celles de #37.
  - Backend PR #47 et frontend PR #148 (22 novembre) : un minuteur resté actif après la libération des sièges d'un spectateur libérait ensuite ses nouveaux sièges trop tôt. Corrigé le 23 novembre.
  - Backend PR #47 (23 novembre) : réserver un siège arrête encore le minuteur partagé, si bien qu'un autre siège du même spectateur, ouvert dans un second onglet, n'expire plus.
  - Frontend PR #161 : les actions sont débloquées avant la fin de la resynchronisation, la sélection libérée par le serveur reste affichée, l'indicateur « connexion rétablie » manque, et la PR entre en conflit avec la frontend PR #148.
- **Décisions** : aucune nouvelle décision.

## Jeudi 26 novembre
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - Journal du lundi 23 novembre, par Junior (frontend PR #167), approuvé et fusionné par Delavie le 24 novembre.
    - #37 et #162 — Compte à rebours et délai commun à toute la sélection, par Glodie (backend PR #47, frontend PR #148), approuvées et fusionnées par Junior le 25 novembre. Le 24 novembre, Glodie a corrigé la réservation confirmée qui coupait encore le minuteur partagé.
    - #163 — Plafonner la sélection d'un spectateur à 3 minutes, par Junior. La frontend PR #165 a été approuvée et fusionnée par Glodie le 24 novembre. La backend PR #49 est entrée en conflit avec la backend PR #47, comme Glodie l'avait signalé. Junior a fusionné `main` dans la branche pour le résoudre, puis Yanis l'a approuvée et fusionnée le 26 novembre.
    - #22 — Voir des statistiques simples de vente par section, par Yanis (backend PR #50, frontend PR #170), approuvées et fusionnées par Junior le 26 novembre.
    - #169 — Baser la sélection uniquement sur un plafond de 2 minutes, par Yanis (backend PR #51, frontend PR #171), approuvées et fusionnées par Junior le 26 novembre. L'issue a été créée le même jour à la suite de la décision ci-dessous.
    - #23 — Dupliquer un événement existant pour créer rapidement une nouvelle séance, par Delavie : la frontend PR #168 a été approuvée et fusionnée par Glodie le 26 novembre. La partie backend (branche `feature/23-dupliquer-evenement`) n'a pas encore de PR, et #23 reste ouverte.
  - En révision :
    - #40 — Indicateur de connexion perdue/rétablie et blocage des actions, par Glodie (frontend PR #161). Le 26 novembre, Glodie a fusionné `main` dans la branche et corrigé les points de la revue précédente. Junior a de nouveau demandé des changements le même jour.
- **Blocage** :
  - Frontend PR #161 (26 novembre) : en rechargeant la page du plan, ou en l'ouvrant directement en étant connecté, « Connexion perdue » reste affiché et tous les sièges sont bloqués.
- **Décisions** :
  - #169 : sur la page de réservation, la sélection se base seulement sur un plafond de 2 minutes (au lieu de 3) à partir du premier siège. Le délai de 60 s, relancé à chaque nouveau siège, est retiré. Raison : peu importe ce que le spectateur faisait pendant la réservation, c'était de toute façon le plafond de 3 minutes qui décidait de la fin de sa sélection, et il ne l'apprenait qu'une fois ce délai passé. Un seul délai, affiché dès le départ, est plus clair.

## Lundi 30 novembre
- **Rencontre** : en ligne.
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - Journal du jeudi 26 novembre, par Junior (frontend PR #172), approuvé et fusionné par Delavie le 27 novembre.
  - En révision :
    - #23 — Dupliquer un événement existant pour créer rapidement une nouvelle séance, par Delavie : le 30 novembre, Delavie a fusionné `main` dans la branche `feature/23-dupliquer-evenement` et ouvert la backend PR #52. Elle attend une revue, et #23 reste ouverte.
    - #40 — Indicateur de connexion perdue/rétablie et blocage des actions, par Glodie (frontend PR #161) : pas de nouveau changement depuis la demande de changements du 26 novembre.
- **Blocage** :
  - Frontend PR #161 : la demande de changements du 26 novembre n'est pas encore réglée.
- **Décisions** : aucune nouvelle décision.

## Jeudi 3 décembre
- **Rencontre** : en classe.
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - Journal du lundi 30 novembre, par Junior (frontend PR #173), approuvé et fusionné par Yanis le 30 novembre.
    - #175 — Mettre à jour « Mes réservations » sans recharger la page, par Junior (frontend PR #177), approuvée et fusionnée par Yanis le 3 décembre. L'issue, créée le même jour, est fermée.
  - En révision :
    - #145 — Voir le nombre d'utilisateurs qui consultent le plan de salle, par Delavie (backend PR #54, frontend PR #179), ouvertes le 3 décembre.
    - #164 — Refuser une confirmation arrivée après l'expiration de la sélection, par Glodie (backend PR #53, frontend PR #178), ouvertes le 3 décembre.
    - #23 — Dupliquer un événement existant, par Delavie (backend PR #52) : toujours en attente d'une revue.
    - #40 — Indicateur de connexion perdue/rétablie et blocage des actions, par Glodie (frontend PR #161) : le 3 décembre, Glodie a fusionné `main` dans la branche.
  - Autres :
    - Delavie a fermé l'issue #150 (le plan d'une grande salle dépasse l'écran sans pouvoir défiler).
    - L'issue #176 (limiter chaque spectateur à 8 billets et 3 transactions par événement) a été créée et assignée à Yanis.
    - L'équipe a commencé la conception du fichier de la présentation orale.
- **Blocage** :
  - La page « Mes réservations » ne se mettait pas à jour : il fallait rafraîchir la page pour voir une réservation qui venait d'être faite. Corrigé le jour même (#175, frontend PR #177).
  - Frontend PR #161 : la demande de changements du 26 novembre n'est pas encore réglée.
- **Décisions** :
  - #145 : le plan de salle affiche seulement le nombre d'utilisateurs qui consultent les sièges, et non plus la liste des personnes connectées. Raison : on ne veut pas exposer d'informations aussi confidentielles sur les autres utilisateurs. L'issue #145 a été modifiée en conséquence.
  - #176 : chaque spectateur est limité à 8 billets et à 3 transactions par événement. Raison : pendant la présentation orale, les personnes présentes essaieront l'application sur leur téléphone en scannant un code QR ; la limite les empêche de sélectionner tous les sièges d'un coup et de bloquer les autres. L'idée d'un budget fixe de 200 $ a été écartée : elle ne limitait rien pour un événement gratuit et aurait soulevé des questions de paiement.
  - #151 : l'équipe reste sur Render pour l'hébergement et abandonne Vercel. Yanis a fermé l'issue (« Finalement on ne le fait pas »). La raison n'a pas été précisée.

## Lundi 7 décembre
- **Rencontre** : en ligne.
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - Journal du jeudi 3 décembre, par Junior (frontend PR #180), approuvé et fusionné par Yanis le 4 décembre.
    - Documentation du backlog et du sprint 3 mise à jour pour #145, #175 et #176, par Junior (frontend PR #181), approuvée et fusionnée par Yanis le 4 décembre.
    - #145 — Voir le nombre d'utilisateurs qui consultent le plan de salle, par Delavie (backend PR #54, frontend PR #179), approuvées et fusionnées par Yanis le 4 décembre. L'issue est fermée.
    - #164 — Refuser une confirmation arrivée après l'expiration de la sélection, par Glodie (backend PR #53, frontend PR #178), approuvées et fusionnées par Yanis le 5 décembre. L'issue reste ouverte.
    - #176 — Limiter chaque spectateur à 8 billets et 3 transactions par événement, par Yanis (backend PR #55, frontend PR #182), ouvertes le 6 décembre, approuvées et fusionnées par Junior le 7 décembre. Yanis a fermé l'issue le 6 décembre, avant la fusion.
    - #23 — Dupliquer un événement existant, par Delavie (backend PR #52), approuvée et fusionnée par Junior le 7 décembre. Delavie a fermé l'issue le 6 décembre, avant la fusion.
  - En révision :
    - #40 — Indicateur de connexion perdue/rétablie et blocage des actions, par Glodie (frontend PR #161) : pas de nouveau changement depuis le 3 décembre.
- **Blocage** :
  - Frontend PR #161 : la demande de changements du 26 novembre n'est pas encore réglée.
- **Décisions** : aucune nouvelle décision.

## Jeudi 10 décembre
- **Rencontre** : en présentiel.
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Terminé (fusionné dans `main`) :
    - Journal du lundi 7 décembre, par Junior (frontend PR #183), approuvé et fusionné par Yanis le 8 décembre.
    - #40 — Indicateur de connexion perdue/rétablie et blocage des actions, par Glodie (frontend PR #161). Le 9 décembre, Glodie a fusionné `main` dans la branche ; Junior a retesté, approuvé et fusionné la PR le même jour. L'issue est fermée.
    - Libérer sur le plan de salle le siège d'une réservation annulée, par Junior (backend PR #56, frontend PR #184), liées à #12 et #14. Le siège annulé restait affiché occupé jusqu'au rechargement de la page. Yanis a approuvé et fusionné les deux PR le 10 décembre.
    - Zone sûre du haut sur mobile et configuration des builds iOS et Android, par Yanis (frontend PR #185). La PR fait aussi viser au build mobile la nouvelle adresse de l'API, `api.theseat.tech`. Delavie l'a approuvée et fusionnée le 10 décembre.
    - Connexion GitHub, Google et Microsoft depuis l'app iOS et Android, et guide de build mobile (`docs/08-build-mobile.md`), par Yanis (backend PR #57, frontend PR #187). La connexion s'ouvre dans une fenêtre de l'app, et le backend renvoie le token à l'app (`seats://connexion-externe`) au lieu du site web. Junior a testé les deux PR (API et site web, sans régression), puis les a approuvées et fusionnées le 10 décembre.
    - Logo du site et icône de l'app mobile, par Yanis (frontend PR #188) : une rangée de sièges, celui du milieu en ambre. Après la demande de changements de Junior, Yanis a réduit la rangée de l'icône Android. Junior a approuvé et fusionné la PR le 10 décembre.
  - Autres :
    - L'issue #164 (refuser une confirmation arrivée après l'expiration de la sélection) a été fermée le 9 décembre.
    - Le 10 décembre, Yanis a poussé directement sur `main` du backend une page de vérification Google Search Console pour l'adresse Render du backend (commit « Vérification pour google »).
    - Glodie s'occupe de poser l'étiquette de la remise.
- **Blocage** :
  - L'équipe a essayé de faire passer l'examen de Google directement avec le domaine de Render (`onrender.com`), puis y a renoncé.
  - Obtenir un nom de domaine personnalisé avec le GitHub Student Developer Pack (pack Éducation) a été difficile.
  - Frontend PR #188 : l'icône Android dépassait de la zone sûre, et les sièges du bord étaient coupés par le masque rond. Corrigé le jour même.
- **Décisions** :
  - Abandon de la vérification auprès de Google. Raison : Google exige un nom de domaine personnalisé, et la vérification prend trop de temps avant d'être accordée.
  - Le nom de domaine `theseat.tech` a été pris avec le compte .tech de Yanis. Raison : il a été difficile d'en obtenir un avec le pack Éducation de GitHub.
  - Remise à zéro de la base Supabase partagée, par Junior le 10 décembre : toutes les tables ont été supprimées (après une sauvegarde), puis recréées par les migrations de `main`. Le seed a remis les quatre comptes de démonstration, deux salles et cinq événements. Raison : repartir de données propres.

## Jeudi 17 décembre
- **Présences** : Glodie, Delavie, Yanis, Junior.
- **Avancé** :
  - Terminé (fusionné dans `main`), le 10 décembre en soirée :
    - Complément du journal du jeudi 10 décembre, par Junior (frontend PR #189), approuvé par Glodie et fusionné par Yanis.
    - Documentation de la remise, par Junior (frontend PR #190) : section « Version en ligne » du README, bilan du sprint 3 et adresses `theseat.tech` dans le guide de déploiement. Yanis a approuvé et fusionné la PR.
    - Lien « Créer un compte » caché par la barre du bas sur mobile, par Yanis (frontend PR #191) : la zone sûre du bas a été ajoutée aux écrans de connexion et d'inscription. Junior a testé, approuvé et fusionné la PR.
  - Autres :
    - L'étiquette `finale-v1` est posée dans les deux dépôts, sur le dernier commit de `main`.
    - Aucun changement dans les deux dépôts depuis le 11 décembre, et aucune PR n'est en attente.
- **Blocage** : aucun.
- **Décisions** : aucune nouvelle décision.
