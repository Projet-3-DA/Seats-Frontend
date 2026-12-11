## Sprint 1 — Alpha (~3 semaines)

- **Objectif** : *un spectateur peut découvrir un événement et réserver un
  siège ; un organisateur peut créer une salle et un événement.*
- **Récits** : #1 (3), #28 (2), #2 (3), #24 (3), #25 (2), #3 (3), #29 (2),
  #4 (3), #5 (3), #30 (2), #6 (3), #26 (3), #27 (2), #7 (3), #42 (2) —
  **39 points**.
- **Responsable de la mêlée** : Delavie.
- **Incrément démontrable** : à partir d'un clone neuf, l'application
  démarre ; on crée un compte organisateur, on se connecte, on crée une
  salle de 40 sièges, on la retrouve dans sa liste, on crée un événement
  qui lui est attribué. Un compte spectateur voit l'événement dans la
  liste, ouvre son plan de salle, réserve deux sièges et les retrouve dans
  « mes réservations ». Une réservation refusée si le siège vient d'être
  pris entretemps est démontrée. La navigation entre toutes ces pages se
  fait via la barre de navigation commune. Chaîne CI verte.

### Bilan (à la remise du 1er octobre)

1. **Points engagés** : 39.
2. **Points livrés** : 39 — un récit à moitié fait vaut zéro point, et les
   15 récits engagés ont du code fusionné dans `main` respectant la
   définition de « terminé » (voir [05-equipe.md](05-equipe.md)).
3. **Vélocité réelle** : 39 points.
4. **Récits abandonnés** : aucun.
5. **Pourquoi** : les 15 récits engagés avaient du code fusionné dans
   `main`, respectant la définition de « terminé », avant la remise du
   1er octobre ; l'ordre d'abandon ci-dessous n'a donc pas eu à être
   appliqué.

## Sprint 2 — Beta (~3 semaines)

- **Objectif** : *un organisateur peut configurer des tarifs et suivre ses
  ventes en direct ; un administrateur supervise la plateforme.*
- **Récits** : #8 (3), #31 (2), #32 (3), #9 (3), #33 (2), #10 (3), #11 (3),
  #34 (2), #12 (3), #13 (3), #35 (2), #14 (3), #19 (3), #36 (2) —
  **37 points**.
- **Ajout en cours de sprint (26 octobre)** : #101 — Se connecter avec
  GitHub (5), exigé pour la version bêta et constaté au point de
  contrôle 2. Il s'ajoute à l'inscription par mot de passe (#1). Engagement
  révisé : **42 points**.
- **Incrément démontrable** : deux spectateurs ouvrent le même plan de
  salle dans deux fenêtres ; le siège que l'un sélectionne passe « en
  sélection » chez l'autre en temps réel, et redevient libre s'il n'est
  pas confirmé. Un test automatisé confirme qu'une requête directe
  contournant l'interface échoue selon le rôle. Une salle a des sections
  à deux tarifs, affichées par couleur. L'organisateur voit ses ventes se
  mettre à jour en direct et peut annuler une réservation ; le spectateur
  peut annuler la sienne. Un compte administrateur voit tous les
  organisateurs et tous les événements de la plateforme, avec détail au
  clic.

### Bilan (à la remise du 29 octobre)

1. **Points engagés** : 42 (37 au départ, plus #101 ajouté le 26 octobre).
2. **Points livrés** : 39. Un récit à moitié fait vaut zéro point. Quatorze récits ont tout leur code
   fusionné dans `main` : #8 (3), #31 (2), #32 (3), #9 (3), #33 (2), #10 (3), #11 (3), #34 (2), #12 (3),
   #13 (3), #35 (2), #14 (3), #36 (2) et #101 (5).
3. **Vélocité réelle** : 39 points (39 au sprint 1).
4. **Récits abandonnés** : la liste globale des organisateurs, #19 du backlog (3), reportée au sprint 3.
5. **Pourquoi** : ce récit a bien une issue GitHub, la #15, créée le 27 août, mais elle n'a eu
   de responsable qu'à la toute fin : elle a été assignée à Delavie le 29 octobre au soir, jour de
   la remise. Son numéro n'est pas non plus celui du backlog (#19, qui est le déploiement sur
   GitHub). Aucune PR n'y a été liée avant la remise. Les autres récits en retard au 26 octobre ont été finis
   avant la remise : #34 fusionné le 28 octobre, #35 le 29 octobre. Le critère de #32 (un siège non
   confirmé redevient libre pour tout le monde) est rempli par le code de #8, fusionné les 25 et
   26 octobre, et l'issue a été fermée le 29 octobre après vérification. Le retard venait surtout de
   sept PR ouvertes le 19 octobre qui ont attendu 6 à 7 jours leur revue (voir la
   [rétrospective du sprint 2](retrospectives/sprint-2.md)).

## Sprint 3 — Version finale (4 semaines, remise le 3 décembre)

- **Objectif** : *le site en ligne est fiable : la réservation résiste à la
  concurrence et aux coupures, la présence est visible, et tout ce que
  l'interface offre fonctionne.*
- **Responsable de la mêlée** : Glodie.
- **Dates** : planification commise le 5 novembre ; points de contrôle les
  12, 19 et 26 novembre et le 3 décembre ; étiquette `finale-v1` sur `main`
  prévue le 3 décembre à 23 h 59, remise reportée au 10 décembre (étiquette
  posée le 10 décembre sur les deux dépôts) ; site en ligne jusqu'au 23 décembre.

### Récits engagés

Les numéros sont ceux des **issues GitHub**. La dernière colonne donne le
numéro du même récit dans `02-backlog.md` quand il diffère. Les responsables
sont ceux assignés sur GitHub au 5 novembre.

| Issue | Récit | Points | MoSCoW | Responsable | Backlog |
|---|---|:---:|---|---|---|
| [#15](../../../issues/15) | Vue globale des organisateurs (reportée du sprint 2) | 3 | Must | Delavie | #19 |
| [#20](../../../issues/20) | Suspendre un compte | 3 | Must | Delavie | |
| [#41](../../../issues/41) | Bloquer la connexion d'un compte suspendu + règle de visibilité | 2 | Must | Delavie | |
| [#16](../../../issues/16) | Voir mon siège redevenir libre si je ne confirme pas dans le délai | 3 | Must | Glodie | #15 |
| [#17](../../../issues/17) | Empêcher deux confirmations simultanées sur le même siège | 3 | Must | Glodie | #16 |
| [#21](../../../issues/21) | Filtrer les événements par date ou lieu | 3 | Should | Yanis | |
| [#22](../../../issues/22) | Statistiques simples de vente par section | 3 | Should | Yanis | |
| [#18](../../../issues/18) | Resynchroniser mon affichage après une coupure de connexion | 3 | Must | Junior | #17 |
| [#37](../../../issues/37) | Afficher le compte à rebours et gérer l'expiration | 2 | Must | Glodie | |
| [#40](../../../issues/40) | Indicateur de connexion perdue/rétablie + blocage des actions | 2 | Must | À assigner | |
| [#145](../../../issues/145) | Voir le nombre d'utilisateurs qui consultent le plan de salle | 3 | Must | Delavie | Nouveau |
| [#38](../../../issues/38) | Test automatisé de confirmation concurrente | 3 | Must | À assigner | |
| [#39](../../../issues/39) | Resynchroniser l'affichage du client dont la confirmation échoue | 2 | Must | À assigner | |
| **Total** | 13 récits (Must : 29 points, Should : 6 points) | **35** | | | |

Répartition : Delavie 11, Glodie 8, Yanis 6, Junior 3, à assigner 7. Le 7 novembre,
Glodie a repris #37, déjà en cours dans [B#47](https://github.com/Projet-3-DA/Seats-Backend/pull/47) et [F#148](https://github.com/Projet-3-DA/Seats-Frontend/pull/148) ;
les PR de Junior sur le même récit ([B#44](https://github.com/Projet-3-DA/Seats-Backend/pull/44), [F#142](https://github.com/Projet-3-DA/Seats-Frontend/pull/142)) ont été fermées sans fusion. La présence est une
exigence de la version finale qu'aucun récit ne couvrait ; ses 3 points sont
une estimation à confirmer en équipe. Le 3 décembre, l'équipe a réduit #145 au
seul nombre d'utilisateurs qui consultent le plan de salle, au lieu de la liste
des personnes connectées : on ne veut pas exposer d'informations aussi
confidentielles sur les autres utilisateurs.

**Non engagés** :

- Le déploiement ([#19](../../../issues/19), #18 du backlog) a été livré le
  29 octobre. Son suivi fait partie de la réserve ci-dessous.
- La connexion Google et Microsoft (#114 du backlog) a été fusionnée au
  sprint 2, hors engagement.
- Dupliquer un événement ([#23](../../../issues/23), `Could`) et changer le
  rôle d'un utilisateur ([#106](../../../issues/106), fermée, à rouvrir au besoin) ne seront pris que s'il
  reste de la capacité.
- Ajoutées le 3 décembre, hors engagement :
  [#175](../../../issues/175) — « Mes réservations » ne se mettait à jour
  qu'après un rafraîchissement de la page (bogue, 1 point proposé) ;
  [#176](../../../issues/176) — limiter chaque spectateur à 8 billets et
  3 transactions par événement (3 points proposés), pour qu'une seule personne
  ne puisse pas bloquer la salle pendant la présentation orale, où le public
  essaiera l'application sur son téléphone.

### Capacité

| Élément | Calcul |
|---|---|
| Vélocité des sprints 1 et 2 | 39 et 39 points |
| Moyenne | (39 + 39) / 2 = 39 points pour environ 3 semaines |
| Ramenée à quatre semaines | 39 / 3 × 4 = **52 points** |
| Récits engagés | 35 points (67 %) |
| Réserve | 52 − 35 = **17 points** (33 %) |

La réserve sert au travail que le sprint exige sans qu'il corresponde à un
récit : stabilité du site en ligne, tests sur le site et depuis un clone neuf,
connexion GitHub avec les deux URL de retour (en ligne et `localhost`),
correction des bogues, et retrait de ce qui n'est pas prêt (aucun bouton inactif
à la remise).

### Ordre d'abandon

Ce qui marche passe avant ce qui s'ajoute. En cas de retard, on abandonne dans
cet ordre, et l'interface correspondante est retirée :

1. [#22](../../../issues/22) — Statistiques par section (`Should`).
2. [#21](../../../issues/21) — Filtres de la liste des événements (`Should`).
3. [#20](../../../issues/20) et [#41](../../../issues/41), ensemble — Suspension
   d'un compte : `Must` du backlog, mais pas une exigence de la version finale.

La concurrence (#17, #38, #39), l'expiration (#16, #37), la resynchronisation
(#18, #40) et la présence ne sont pas négociables : la version finale les exige.

### Incrément démontrable

Sur le site en ligne, à la version `finale-v1` : un siège en sélection non
confirmé se libère après le délai, avec compte à rebours visible ; deux
confirmations envoyées au même instant sur le même siège n'en laissent passer
qu'une, ce qu'un test de concurrence vérifie dans la CI, et la personne refusée
en est informée. Une coupure réseau est suivie d'une resynchronisation correcte
du plan, avec indicateur visuel. Le plan de salle affiche le nombre
d'utilisateurs qui le consultent, et ce nombre baisse quand une personne part. Un administrateur voit tous les organisateurs et suspend
un compte, qui ne peut plus se connecter.

### Bilan (à la remise du 10 décembre)

1. **Points engagés** : 35.
2. **Points livrés** : 35. Les 13 récits engagés ont leur code dans `main` à l'étiquette `finale-v1` :
   #15 (3), #20 (3), #41 (2), #16 (3), #17 (3), #21 (3), #22 (3), #18 (3), #37 (2), #40 (2), #145 (3),
   #38 (3) et #39 (2). Hors engagement, #23, #175 et #176 ont aussi été livrés, ainsi que la
   connexion depuis l'app mobile et le nom de domaine `theseat.tech`.
3. **Vélocité réelle** : 35 points en quatre semaines (39 aux sprints 1 et 2, en trois semaines).
4. **Récits abandonnés** : aucun ; l'ordre d'abandon n'a pas eu à être appliqué.
5. **Pourquoi** : la remise a été reportée du 3 au 10 décembre, et deux récits n'ont été fusionnés
   qu'après le 3 : #145 le 4 décembre, et #40 le 9 décembre. La PR de #40 (frontend PR #161),
   ouverte le 19 novembre, a reçu plusieurs demandes de changements avant d'être approuvée. Trois
   récits ont été fermés sans PR liée : #16 et #17, parce que l'unicité en base est testée depuis le
   sprint 1 (#27) et que l'expiration de la sélection a été reprise par #37, #162 et #169 ; #18,
   dont le rechargement du plan à la reconnexion est arrivé avec #40. Le test de #38 (confirmations
   simultanées contre un vrai Postgres) tourne dans la CI du backend depuis le 27 septembre, mais
   l'issue est restée ouverte.

## Capacité du sprint 1

| Élément | Calcul |
|---|---|
| Blocs de cours dans le sprint 1 | 6 blocs × 3 h = 18 h |
| Travail personnel | 3 h/semaine × 3 semaines = 9 h |
| Total par personne | 27 h |
| Équipe de 4 | 108 heures-personne |
| Moins rituels, coordination, revues (~20 %) | ≈ **86 h de développement** |

Nous ne connaissons pas encore notre vélocité. En proportion des 65 h /
~20 points du gabarit (équipe de 3), nos 86 h suggèrent une capacité brute
d'environ **26 points** ; après correction du biais d'optimisme (−30 %),
une estimation prudente viserait plutôt **18 points** pour un premier
sprint.

Nous avons choisi de nous engager tout de même sur **39 points** au
sprint 1, en connaissance du risque, pour deux raisons : plusieurs récits
(créer un compte, créer une salle, créer un événement) touchent des
opérations CRUD que l'équipe a déjà pratiquées dans d'autres cours et
estime donc moins risquées que ne le suggère leur nombre de points ; et
nous préférons prendre ce risque tôt, quand il reste deux sprints pour
corriger le tir, plutôt que de découvrir un écart de vélocité au sprint 3.
L'ordre d'abandon ci-dessous est notre filet de sécurité si l'écart se
confirme dès les premières mêlées.

## Ordre d'abandon

Tous les récits du sprint 1 sont `Must`, avec des dépendances fortes entre
eux (créer une salle avant un événement, créer un événement avant de le
lister, etc.) — il n'y a donc pas de récit du sprint 1 qui puisse sauter
sans casser l'objectif. Si nous prenons du retard, l'abandon se fait plutôt
en **repoussant des récits entiers au sprint suivant**, dans cet ordre :

1. [#7](../../../issues/7) — Voir mes réservations : utile, mais l'objectif du sprint tient déjà
   sans lui si la réservation elle-même (#6) fonctionne.
2. [#6](../../../issues/6), [#26](../../../issues/26), [#27](../../../issues/27) — Réserver un ou plusieurs sièges libres et
   sa gestion de concurrence, *en dernier recours seulement* : sans eux, le
   sprint ne démontre plus rien d'utile au spectateur, mais il reste
   préférable de livrer un incrément partiel plutôt qu'un sprint vide.

Si #6 ou #7 saute, [#42](../../../issues/42) (navbar) doit aussi être ajusté : ses liens
dépendent des pages effectivement livrées ce sprint-là.

La création de compte (#1), de salle (#2) et d'événement (#3) ne sont pas
négociables : sans eux, aucun autre récit du produit n'a de sens.

Pour les sprints 2 et 3, l'ordre d'abandon suit MoSCoW en priorité : les
`Should` (#21, #22) et le `Could` (#23) sautent avant tout récit `Must`.
