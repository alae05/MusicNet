# Portail musical — deux déploiements sur music_net

Les deux variantes utilisent la même application Apple et Deezer. Chaque dossier est autonome.
Docker Desktop doit fonctionner en mode Linux. Sous Windows, lancer Demarrer.cmd dans le dossier choisi.
Arreter.cmd arrête uniquement la variante correspondante.

| Variante | Interface | Lancement |
|---|---|---|
| V1-Dockerfile | http://localhost:8081/ | docker build et docker run |
| V2-Compose | http://localhost:8082/ | docker compose up -d --build |

## Diagrammes UML

Les deux variantes partagent le même code métier. Les diagrammes communs décrivent les classes et le traitement d’une requête avec Redis.

- [Classes communes](Documentation/Classes.svg)
- [Séquence commune — Apple HIT et Deezer MISS](Documentation/Sequence.svg)
- [Déploiement V1 — Dockerfile et commandes Docker](Documentation/Deploiement-V1-Dockerfile.svg)
- [Déploiement V2 — Docker Compose](Documentation/Deploiement-V2-Compose.svg)

## Architecture

    Navigateur → frontend :80 → backend Express :3002 → Redis :6379
                                              └→ Apple et Deezer si nécessaire

Le navigateur appelle /api/pistes sur la même adresse que la page.
Le frontend sert les fichiers statiques et transmet les requêtes /api/ au backend par son nom Docker.
Le backend utilise Redis pendant 300 secondes par fournisseur. Le mode démo a ses propres clés.
Seul le frontend publie un port Windows. Les deux variantes utilisent le même réseau bridge
music_net et des noms distincts. Elles peuvent communiquer sur ce réseau. Il ne les isole pas.

## V1-Dockerfile

Demarrer.cmd contient toutes les commandes docker build et docker run. Au premier lancement,
le script crée le réseau s’il manque puis les trois conteneurs. Aux lancements suivants, il
redémarre les conteneurs existants. Pour déployer une modification du code, il faut recréer
le conteneur concerné à partir de la nouvelle image.

    docker network inspect music_net
    docker exec music-cli-backend npm test
    docker exec music-cli-redis redis-cli PING
    docker logs music-cli-backend

## V2-Compose

Compose réutilise les Dockerfile du frontend et du backend et utilise l’image officielle Redis.
Le réseau est externe pour permettre aux deux déploiements de coexister. Demarrer.cmd le crée
si nécessaire. Pour un lancement manuel depuis V2-Compose, créer music_net une seule fois
avec docker network create music_net si le réseau est absent, puis exécuter

    docker compose up -d --build
    docker compose ps
    docker compose exec -T backend npm test
    docker compose exec -T redis redis-cli PING
    docker compose stop

## Démonstration

Cocher la simulation sur chaque interface et cliquer sur Actualiser. Après expiration du cache,
le premier chargement affiche MISS, puis le suivant HIT. Les fournisseurs sont simulés mais
les échanges entre le frontend, Express et Redis sont réels.
