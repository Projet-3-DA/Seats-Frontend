# Seats
Seats permet à un organisateur (troupe, ciné-club, salle communautaire) de vendre les places d'un événement sur un plan de salle interactif, et à un spectateur de réserver ses sièges en temps réel, sans risque de double réservation. Un administrateur supervise tous les événements de la plateforme.
## Version en ligne
- **Application** : https://www.theseat.tech
- **API** : https://api.theseat.tech/api (temps réel Socket.IO sur https://api.theseat.tech)
- **Version remise** : étiquette `finale-v1`, posée sur `main` des deux dépôts le 10 décembre.

On s'y connecte avec les [comptes de démonstration](#comptes-de-démonstration) ou avec GitHub, Google ou Microsoft. Le site est hébergé sur Render, la base de données sur Supabase ; après 15 minutes sans visite, le premier chargement peut prendre jusqu'à une minute (voir [Déploiement](./docs/07-deploiement.md)).

## Démarrer l'application
Seul Docker est nécessaire. Depuis un clone neuf de ce dépôt :

```bash
git clone https://github.com/Projet-3-DA/Seats-Frontend.git
cd Seats-Frontend
docker compose up --build
```

Avant de lancer, placer le fichier `.env` à la racine du dépôt (à côté de `compose.yml`). Ses variables sont décrites dans [`.env.example`](.env.example) ; sans lui, l'application démarre mais la connexion GitHub ne fonctionne pas.

Il n'est pas nécessaire de cloner le dépôt de l'API ([Seats-Backend](https://github.com/Projet-3-DA/Seats-Backend)) : `compose.yml` construit son image directement depuis GitHub (dossier `backend/` de la branche `main`).

**Sous Windows**, si la construction échoue avec `failed to execute bake: exit status 1` (bug de Docker Compose avec un contexte de build distant), désactiver bake avant de relancer :

```powershell
$env:COMPOSE_BAKE="false"
docker compose up --build
```

Puis ouvrir http://localhost:5173 (l'API écoute sur http://localhost:3000/api). Le premier démarrage prend quelques minutes (construction des images). La base de données est créée et migrée automatiquement ; ses données sont conservées dans un volume Docker et survivent à un redémarrage (`docker compose down` puis `docker compose up`). `docker compose down -v` la remet à zéro.

La version en ligne (https://www.theseat.tech, Render + Supabase) est redéployée automatiquement à chaque fusion dans `main` : voir [Déploiement](./docs/07-deploiement.md). Pour installer l'app sur un iPhone ou un téléphone Android, voir [Build de l'app iOS et Android](./docs/08-build-mobile.md).

### Connexion
- **Avec GitHub, Google ou Microsoft** : boutons « Continuer avec … » sur les pages de connexion et d'inscription (rôle attribué : voir ci-dessous).
- **Comptes de démonstration** (courriel + mot de passe), un par rôle, ci-dessous.
- **Inscription** (courriel + mot de passe) : on y choisit le rôle spectateur ou organisateur.

Un compte créé avec GitHub, Google ou Microsoft depuis la page **de connexion** reçoit le rôle `spectateur`. Depuis la page **d'inscription**, il reçoit le rôle sélectionné (spectateur ou organisateur). Un compte existant garde toujours son rôle.

### Comptes de démonstration
Créés automatiquement au démarrage (mot de passe : `Demo1234!`).

| Rôle | Courriel |
|---|---|
| Spectateur | `spectateur@seats.demo` |
| Second spectateur | `spectateur2@seats.demo` |
| Organisateur | `organisateur@seats.demo` |
| Administrateur | `admin@seats.demo` |

### Données de démonstration
Au démarrage, la base contient aussi 2 salles (« Grande salle » 50 sièges, « Petit studio » 18 sièges), 5 événements à venir (avec ou sans affiche, dont un gratuit) et 9 sièges déjà réservés, pour pouvoir naviguer sans rien créer. Ces données sont recréées seulement si elles n'existent pas : un redémarrage ne les duplique pas.

### Lancer les tests
```bash
cd frontend && npm install && npm test
```
Les tests du backend (dépôt Seats-Backend) se lancent avec `npm test` dans son dossier `backend/`.

### Éléments simulés dans cette version bêta
- Les **salles, événements et réservations ci-dessus** sont des données de démonstration.
- Sans affiche fournie, un événement reçoit une **image aléatoire de démonstration** (picsum.photos).
- Le **téléversement d'un fichier** d'affiche demande un stockage Supabase non configuré dans Docker : utiliser un lien d'image.

## Équipe
- Oughlis Yanis
- Illunga Katanga Glodie
- Dossouh Delavie
- Agbloyoe Oladé Junior
## Liens
- [Vision](./docs/01-vision.md)
- [Backlog](./docs/02-backlog.md)
- [Conception](./docs/03-conception.md)
- [Sprints](./docs/04-sprints.md)
- [Equipe](./docs/05-equipe.md)
- [Risques](./docs/06-risques.md)
- [Déploiement](./docs/07-deploiement.md)
- [Build de l'app iOS et Android](./docs/08-build-mobile.md)
- [Journal](./docs/journal.md)
- [Règles de confidentialité](./docs/confidentialite.md)
- [Conditions d'utilisation](./docs/conditions-utilisation.md)
