# Rôles
| **Sprint** | **Scrum Master** |
| :---: | :--- |
| 1 | Delavie |
| 2 | Yanis |
| 3 | Glodie |
---

# Rituels

- **Mêlée** : Au début de chaque cours pendant 10 minutes
- **Planification** : pendant le premier bloc de cours de chaque sprint
- **Revue** : au dernier bloc de chaque sprint, incrément démontré au professeur.
- **Rétrospective** : après la revue, pendant 30 minutes; on en sort avec un changement précis, assigné à quelqu'un, vérifié à la rétrospective suivante.
- **Sprint 3** : ni revue ni rétrospective. Un point de contrôle noté chaque jeudi (12, 19 et 26 novembre, 3 décembre), avec toute l'équipe présente, et une entrée de journal à la fin de chaque bloc.

# Définition de « terminé »

Un récit est terminé quand :

- le code est fusionné dans `main` par une demande de tirage revue par un
  coéquipier;
- l'intégration continue est verte;
- des tests automatisés couvrent le comportement ajouté, cas d'erreur inclus;
- tous les critères d'acceptation du récit sont satisfaits;
- l'application démarre à partir d'un clone neuf;
- la documentation utilisateur est à jour si le récit change l'interface.

# Conventions

### Convention de nommage des branches
type/numero-issue-description-courte
**Exemples**
feature/12-plan-salle-interactif
feature/8-auth-inscription-jwt
bug/23-timer-expiration-siege
chore/5-setup-docker-compose

Les types correspondent aux labels :
- feature/ — nouvelle fonctionnalité
- bug/ — correction

Les règles :
- Tout en minuscules
- Tirets à la place des espaces
- Le numéro d'issue en premier — ça permet de retrouver la branche depuis l'issue GitHub et vice versa
- Description courte, 3-5 mots max

Les branches protégées que l'équipe ne touche jamais directement :
- main — production

### Format des messages de commit
Les types :
- feat — nouvelle fonctionnalité
- fix — correction de bug
- chore — tâche technique
- test — ajout ou modification de tests
- docs — documentation
- refactor — restructuration sans changement de comportement
- style — formatage, lint (pas de logique)
Les règles :
- Verbe à l'infinitif, pas au passé (ajouter pas ajouté)
- Maximum 72 caractères
- Le scope entre parenthèses correspond à tes labels de domaine (auth, ui, realtime, booking)
- Jamais de fix stuff, wip, update seul — trop vague

**Exemple de message**: feat(auth): Ajouter endpoint POST /register

### Règles de revue de code

Avant d'ouvrir la PR :
- La branche est à jour avec main (rebase ou merge)
- Les tests passent localement
- Pas de console.log oubliés
- Le titre de la PR reprend le nom de l'issue + Closes #N dans la description

Le reviewer doit vérifier :
- La logique métier correspond aux critères d'acceptation de l'issue
- Pas de duplication de code évidente
- Les cas limites sont gérés (ex : que se passe-t-il si le siège est déjà pris ?)
- Les noms de variables/fonctions sont clairs

Ce que le reviewer ne doit PAS faire :
- Bloquer pour du style (indentation, espaces) — c'est le rôle du linter/prettier
- Réécrire le code de l'autre à sa place
- Approuver sans avoir lu

Les règles de l'équipe à décider ensemble :
- Minimum 1 approbation avant de merger (idéalement 2 sur les features critiques comme realtime et booking)
- L'auteur de la PR ne merge jamais lui-même sans approbation
- Un commentaire de review doit être résolu avant le merge — pas ignoré
- Délai max pour reviewer : 24h pour ne pas bloquer l'avancement des autres
- Une seule issue en cours à la fois par personne, pour éviter d'accumuler du travail à moitié fait

# Journal

Le journal est tenu dans [journal.md](journal.md) une entrée par bloc de cours

# Contributions individuelles

## Soumission (sprint 0)

| Membre | Contributions à la soumission |
|---|---|
| Oladé | J'ai rédigé les récits utilisateurs, créé et rempli les issues GitHub, ajouté les labels, organisé le tableau Kanban, et contribué aux autres livrables de l'équipe |
| Yanis | J'ai fait le [README](../README.md), [vision.md](01-vision.md), [equipe.md](05-equipe.md) et [risques.md](06-risques.md) |
| Glodie | J'ai fait le [conception.md](03-conception.md), le diagramme, ainsi que les maquettes
| Delavie | J'ai fait le [backlog.md](02-backlog.md) et [sprints.md](04-sprints.md) |

## Sprint 1

Établi à partir de l'historique Git des deux dépôts au 1er octobre 2026. Une PR est attribuée à la personne qui en a écrit les commits, pas à celle qui l'a fusionnée. `B#n` renvoie à une PR de [Seats-Backend](https://github.com/Projet-3-DA/Seats-Backend/pulls), `F#n` à une PR de [Seats-Frontend](https://github.com/Projet-3-DA/Seats-Frontend/pulls).

| Membre | Récits (points) et PR | Points | Autres réalisations |
|---|---|:---:|---|
| Yanis | #2 Créer une salle (3) — [B#1](https://github.com/Projet-3-DA/Seats-Backend/pull/1), [F#47](https://github.com/Projet-3-DA/Seats-Frontend/pull/47)<br>#25 Voir la liste de mes salles (2) — [B#14](https://github.com/Projet-3-DA/Seats-Backend/pull/14), [F#59](https://github.com/Projet-3-DA/Seats-Frontend/pull/59)<br>#4 Voir la liste des événements à venir (3) — [F#43](https://github.com/Projet-3-DA/Seats-Frontend/pull/43), [F#60](https://github.com/Projet-3-DA/Seats-Frontend/pull/60) | 8 | Structure du backend (routage, variables d'environnement, architecture contrôleur-service, CORS) et du frontend Expo ; Dockerfile et workflow de construction des images ([B#7](https://github.com/Projet-3-DA/Seats-Backend/pull/7), [F#50](https://github.com/Projet-3-DA/Seats-Frontend/pull/50)) ; correctifs `docker compose` et redirection vers la connexion après inscription ([F#68](https://github.com/Projet-3-DA/Seats-Frontend/pull/68)) ; `.gitattributes` pour que le backend démarre depuis un clone Windows ([B#20](https://github.com/Projet-3-DA/Seats-Backend/pull/20)) ; fusion des PR prêtes le 28 septembre. |
| Glodie | #1 Créer un compte (3) — [B#5](https://github.com/Projet-3-DA/Seats-Backend/pull/5), [F#45](https://github.com/Projet-3-DA/Seats-Frontend/pull/45)<br>#7 Voir mes réservations (3) — [B#18](https://github.com/Projet-3-DA/Seats-Backend/pull/18), [F#70](https://github.com/Projet-3-DA/Seats-Frontend/pull/70)<br>#26 Refuser une réservation si un siège a été pris entretemps (3) — [B#19](https://github.com/Projet-3-DA/Seats-Backend/pull/19), [F#71](https://github.com/Projet-3-DA/Seats-Frontend/pull/71) | 9 | Correctif de la barre de navigation : « Se connecter » au lieu du profil quand on est déconnecté, #42 ([F#73](https://github.com/Projet-3-DA/Seats-Frontend/pull/73)) ; mise à jour de [conception.md](03-conception.md) pour l'aligner sur le code (routes, modèle de données). |
| Delavie | #28 Se connecter et maintenir ma session (2) — [B#11](https://github.com/Projet-3-DA/Seats-Backend/pull/11), [F#54](https://github.com/Projet-3-DA/Seats-Frontend/pull/54)<br>#5 Afficher le plan de salle avec l'état des sièges (3) — [B#3](https://github.com/Projet-3-DA/Seats-Backend/pull/3), [F#46](https://github.com/Projet-3-DA/Seats-Frontend/pull/46)<br>#24 Générer et afficher le plan de sièges (3) — [B#13](https://github.com/Projet-3-DA/Seats-Backend/pull/13), [F#58](https://github.com/Projet-3-DA/Seats-Frontend/pull/58)<br>#30 Empêcher la sélection d'un siège déjà réservé (2) — [B#17](https://github.com/Projet-3-DA/Seats-Backend/pull/17) | 10 | Scrum Master du sprint 1 ; création de salles, d'événements et envoi d'affiches réservés aux organisateurs, avec redirection de `/organisateur` vers la connexion ([F#77](https://github.com/Projet-3-DA/Seats-Frontend/pull/77), [B#21](https://github.com/Projet-3-DA/Seats-Backend/pull/21) en revue) ; README du backend (même PR [B#21](https://github.com/Projet-3-DA/Seats-Backend/pull/21)) ; tableau des contributions du sprint 1 dans [equipe.md](05-equipe.md) et bilan des risques dans [risques.md](06-risques.md). |
| Oladé | #3 Créer un événement (3) et #29 Attribuer une salle existante (2) — [B#2](https://github.com/Projet-3-DA/Seats-Backend/pull/2), [B#4](https://github.com/Projet-3-DA/Seats-Backend/pull/4), [F#44](https://github.com/Projet-3-DA/Seats-Frontend/pull/44), [F#48](https://github.com/Projet-3-DA/Seats-Frontend/pull/48)<br>#6 Réserver un ou plusieurs sièges (3) — [B#12](https://github.com/Projet-3-DA/Seats-Backend/pull/12), [B#16](https://github.com/Projet-3-DA/Seats-Backend/pull/16), [F#55](https://github.com/Projet-3-DA/Seats-Frontend/pull/55), [F#63](https://github.com/Projet-3-DA/Seats-Frontend/pull/63)<br>#27 Garantir l'unicité en base contre les réservations concurrentes (2) — [B#10](https://github.com/Projet-3-DA/Seats-Backend/pull/10), [B#12](https://github.com/Projet-3-DA/Seats-Backend/pull/12)<br>#42 Barre de navigation commune (2) — [F#56](https://github.com/Projet-3-DA/Seats-Frontend/pull/56) | 12 | Configuration de Prisma et Supabase ; tests automatisés et intégration continue GitHub Actions ([B#8](https://github.com/Projet-3-DA/Seats-Backend/pull/8), [B#9](https://github.com/Projet-3-DA/Seats-Backend/pull/9), [F#49](https://github.com/Projet-3-DA/Seats-Frontend/pull/49), [F#51](https://github.com/Projet-3-DA/Seats-Frontend/pull/51), [F#52](https://github.com/Projet-3-DA/Seats-Frontend/pull/52), [F#53](https://github.com/Projet-3-DA/Seats-Frontend/pull/53)) ; démarrage complet avec `docker compose` depuis un clone neuf, migrations et comptes de démonstration ([B#15](https://github.com/Projet-3-DA/Seats-Backend/pull/15), [F#61](https://github.com/Projet-3-DA/Seats-Frontend/pull/61)) ; correctifs : tarif gratuit ([F#62](https://github.com/Projet-3-DA/Seats-Frontend/pull/62)), pas de retour vers la connexion une fois authentifié ([F#66](https://github.com/Projet-3-DA/Seats-Frontend/pull/66)), salles chargées avec le jeton ([F#67](https://github.com/Projet-3-DA/Seats-Frontend/pull/67)) ; tenue du [journal](journal.md) ([F#69](https://github.com/Projet-3-DA/Seats-Frontend/pull/69), [F#72](https://github.com/Projet-3-DA/Seats-Frontend/pull/72)). |
| **Total** | 15 récits | **39** | |

## Sprint 2

Établi à partir de l'historique Git des deux dépôts au 29 octobre 2026, avec les mêmes règles qu'au sprint 1 : une PR est attribuée à la personne qui en a écrit les commits, et un récit n'est compté que si tout son code (backend et frontend) est fusionné dans `main`. Les PR de #8 fusionnées le 16 octobre ([B#23](https://github.com/Projet-3-DA/Seats-Backend/pull/23) et [F#92](https://github.com/Projet-3-DA/Seats-Frontend/pull/92)) visaient la branche `dev-main` ; leur version finale est arrivée dans `main` par [B#28](https://github.com/Projet-3-DA/Seats-Backend/pull/28) et [F#96](https://github.com/Projet-3-DA/Seats-Frontend/pull/96).

| Membre | Récits (points) et PR | Points | Autres réalisations |
|---|---|:---:|---|
| Yanis | #8 Voir un siège passer « en sélection » en temps réel (3) — [B#23](https://github.com/Projet-3-DA/Seats-Backend/pull/23), [B#28](https://github.com/Projet-3-DA/Seats-Backend/pull/28), [F#92](https://github.com/Projet-3-DA/Seats-Frontend/pull/92), [F#96](https://github.com/Projet-3-DA/Seats-Frontend/pull/96)<br>#31 Empêcher la sélection d'un siège déjà en sélection par un autre (2) — [B#28](https://github.com/Projet-3-DA/Seats-Backend/pull/28)<br>#10 Modifier une salle tant qu'aucun événement ne l'utilise (3) — [B#26](https://github.com/Projet-3-DA/Seats-Backend/pull/26), [F#94](https://github.com/Projet-3-DA/Seats-Frontend/pull/94)<br>#34 Afficher les sections par couleur sur le plan de salle (2) — [F#128](https://github.com/Projet-3-DA/Seats-Frontend/pull/128)<br>#32 Libérer automatiquement un siège en sélection non confirmé (3) — [B#28](https://github.com/Projet-3-DA/Seats-Backend/pull/28), [F#96](https://github.com/Projet-3-DA/Seats-Frontend/pull/96) (critère rempli par le code de #8, issue fermée le 29 octobre) | 13 | Responsable de la mêlée du sprint 2 ; construction de l'image du backend depuis le tag `alpha-v1` dans `compose.yml` (7 octobre) ; fusion de [B#27](https://github.com/Projet-3-DA/Seats-Backend/pull/27) et [F#91](https://github.com/Projet-3-DA/Seats-Frontend/pull/91) ; correctif : le récapitulatif se ferme quand la sélection expire ([F#122](https://github.com/Projet-3-DA/Seats-Frontend/pull/122)). |
| Glodie | #12 Annuler une réservation à venir (3) — [B#30](https://github.com/Projet-3-DA/Seats-Backend/pull/30), [F#97](https://github.com/Projet-3-DA/Seats-Frontend/pull/97)<br>#35 Mettre à jour les statistiques de vente en direct (2) — [B#41](https://github.com/Projet-3-DA/Seats-Backend/pull/41), [F#132](https://github.com/Projet-3-DA/Seats-Frontend/pull/132) | 5 | Correctif : prix affiché en dollars canadiens dans « Mes réservations » ([F#91](https://github.com/Projet-3-DA/Seats-Frontend/pull/91)) ; fusion de [B#31](https://github.com/Projet-3-DA/Seats-Backend/pull/31), [B#34](https://github.com/Projet-3-DA/Seats-Backend/pull/34), [B#35](https://github.com/Projet-3-DA/Seats-Backend/pull/35) et [B#40](https://github.com/Projet-3-DA/Seats-Backend/pull/40). |
| Delavie | #13 Voir en direct l'état de vente d'un événement (3) — [B#24](https://github.com/Projet-3-DA/Seats-Backend/pull/24), [F#93](https://github.com/Projet-3-DA/Seats-Frontend/pull/93)<br>#14 Annuler une réservation en tant qu'organisateur (3) — [B#25](https://github.com/Projet-3-DA/Seats-Backend/pull/25), [F#95](https://github.com/Projet-3-DA/Seats-Frontend/pull/95)<br>#11 Configurer des sections à tarifs différents (3) — [B#33](https://github.com/Projet-3-DA/Seats-Backend/pull/33), [F#100](https://github.com/Projet-3-DA/Seats-Frontend/pull/100) | 9 | Résolution des conflits de fusion de #11 avec #8, #9 et #12 ; rétrospective du sprint 2 ([F#115](https://github.com/Projet-3-DA/Seats-Frontend/pull/115)), bilan du sprint 2 dans [sprints.md](04-sprints.md) ([F#116](https://github.com/Projet-3-DA/Seats-Frontend/pull/116), [F#126](https://github.com/Projet-3-DA/Seats-Frontend/pull/126)) et ce tableau ([F#118](https://github.com/Projet-3-DA/Seats-Frontend/pull/118)) ; mise à jour de [conception.md](03-conception.md) pour le sprint 2, #113 ([F#127](https://github.com/Projet-3-DA/Seats-Frontend/pull/127)) ; fusion de [F#123](https://github.com/Projet-3-DA/Seats-Frontend/pull/123), [F#128](https://github.com/Projet-3-DA/Seats-Frontend/pull/128), [F#129](https://github.com/Projet-3-DA/Seats-Frontend/pull/129), [F#130](https://github.com/Projet-3-DA/Seats-Frontend/pull/130) et [B#37](https://github.com/Projet-3-DA/Seats-Backend/pull/37). |
| Oladé | #9 Restreindre les actions selon mon rôle, vérifié côté serveur (3) et #33 Tester le contournement direct des restrictions par rôle (2) — [B#27](https://github.com/Projet-3-DA/Seats-Backend/pull/27)<br>#36 Liste globale des événements + détail au clic (2) — [B#31](https://github.com/Projet-3-DA/Seats-Backend/pull/31), [F#98](https://github.com/Projet-3-DA/Seats-Frontend/pull/98)<br>#101 Se connecter avec GitHub (5), ajouté le 26 octobre — [B#34](https://github.com/Projet-3-DA/Seats-Backend/pull/34), [F#119](https://github.com/Projet-3-DA/Seats-Frontend/pull/119) | 12 | Fusion de 13 des 18 PR de récits du sprint ; correctif des tests de la supervision après #11 ([B#38](https://github.com/Projet-3-DA/Seats-Backend/pull/38)). Inscription remise à côté de la connexion externe, avec choix du rôle ([B#36](https://github.com/Projet-3-DA/Seats-Backend/pull/36), [F#123](https://github.com/Projet-3-DA/Seats-Frontend/pull/123)) ; lint du backend dans la CI ([B#40](https://github.com/Projet-3-DA/Seats-Backend/pull/40)). Hors engagement du sprint : connexion Google et Microsoft (#114 : [B#35](https://github.com/Projet-3-DA/Seats-Backend/pull/35), [F#120](https://github.com/Projet-3-DA/Seats-Frontend/pull/120)), règles de confidentialité et conditions d'utilisation ([F#117](https://github.com/Projet-3-DA/Seats-Frontend/pull/117)), retrait du tarif de la liste des événements ([F#124](https://github.com/Projet-3-DA/Seats-Frontend/pull/124)), retour à la liste après publication ([F#129](https://github.com/Projet-3-DA/Seats-Frontend/pull/129)), déploiement sur Render (#19 : [F#130](https://github.com/Projet-3-DA/Seats-Frontend/pull/130), [F#131](https://github.com/Projet-3-DA/Seats-Frontend/pull/131)). |
| **Total** | 14 récits | **39** | |

## Sprint 3

Engagement au 5 novembre 2026, à mettre à jour à la remise. Les récits et les points viennent de [sprints.md](04-sprints.md), où les numéros sont ceux des issues GitHub. Comme aux sprints précédents, un récit n'est compté comme livré que si tout son code (backend et frontend) est fusionné dans `main`. Les responsables sont ceux assignés sur GitHub au 5 novembre.

| Membre | Récits engagés (points) | Points engagés | Réalisé au 7 novembre |
|---|---|:---:|---|
| Yanis | #21 Filtrer les événements (3)<br>#22 Statistiques de vente par section (3) | 6 | Image Docker construite aussi sur le tag `beta-v1` ([B#42](https://github.com/Projet-3-DA/Seats-Backend/pull/42), [F#138](https://github.com/Projet-3-DA/Seats-Frontend/pull/138)). |
| Glodie | #16 Voir mon siège redevenir libre après le délai (3)<br>#17 Empêcher deux confirmations simultanées (3)<br>#37 Compte à rebours et expiration (2) | 8 | Responsable de la mêlée du sprint 3 ; #37 repris le 7 novembre : compte à rebours et message à l'expiration de la sélection ([B#47](https://github.com/Projet-3-DA/Seats-Backend/pull/47), [F#148](https://github.com/Projet-3-DA/Seats-Frontend/pull/148)) en révision. |
| Delavie | #15 Vue globale des organisateurs (3)<br>#20 Suspendre un compte (3)<br>#41 Bloquer la connexion d'un compte suspendu (2)<br>#145 Nombre d'utilisateurs sur le plan de salle (3) | 11 | #15 : [B#43](https://github.com/Projet-3-DA/Seats-Backend/pull/43), [F#140](https://github.com/Projet-3-DA/Seats-Frontend/pull/140), [F#141](https://github.com/Projet-3-DA/Seats-Frontend/pull/141) et [F#153](https://github.com/Projet-3-DA/Seats-Frontend/pull/153) fusionnées ; #20 : [B#46](https://github.com/Projet-3-DA/Seats-Backend/pull/46) et [F#149](https://github.com/Projet-3-DA/Seats-Frontend/pull/149) fusionnées ; #41 : [B#48](https://github.com/Projet-3-DA/Seats-Backend/pull/48) et [F#154](https://github.com/Projet-3-DA/Seats-Frontend/pull/154) en révision ; défilement du plan de salle ([F#144](https://github.com/Projet-3-DA/Seats-Frontend/pull/144)) fusionné. |
| Junior (Oladé) | #18 Resynchroniser mon affichage après une coupure (3) | 3 | #37 cédé à Glodie le 7 novembre, [B#44](https://github.com/Projet-3-DA/Seats-Backend/pull/44) et [F#142](https://github.com/Projet-3-DA/Seats-Frontend/pull/142) fermées sans fusion ; journal du 2 novembre ([F#139](https://github.com/Projet-3-DA/Seats-Frontend/pull/139)) ; planification du sprint 3. |
| À assigner | #38 Test automatisé de confirmation concurrente (3)<br>#39 Resynchroniser le client dont la confirmation échoue (2)<br>#40 Indicateur de connexion et blocage des actions (2) | 7 | |
| **Total** | 13 récits | **35** | Livrés : #15 et #20 (6 points). |
