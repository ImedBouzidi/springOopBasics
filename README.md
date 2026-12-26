# Command Center — Gestion militaire

Démonstrateur full-stack **Java 17 / Spring Boot 4 / JPA / Spring Security / Angular 19**, construit
comme support d’entretien technique junior. Le domaine est volontairement simple à raconter : des
bases, des unités, des militaires et des missions. Le code, lui, montre les notions attendues : POO,
IoC, interfaces, classes abstraites, DTO, exceptions vérifiées et non vérifiées, handler global,
relations JPA EAGER/LAZY, structures de données, et une API sécurisée par **JWT** (login/logout,
rôles, BCrypt, filtre stateless).

Toutes les explications sont en français, avec un ton « pour les nuls » : une idée = un exemple
militaire + l’endroit exact où la trouver dans le code.

---

## 1. Lancer le projet en 2 minutes

### Prérequis

| Outil | Version conseillée |
|---|---|
| Java JDK | **17** (le projet compile en `release 17`) |
| Maven | 3.9+ |
| Node.js | 20+ (testé avec Node 24) |
| npm | 10+ |
| Docker | optionnel, uniquement pour PostgreSQL |

> Si `mvn -version` affiche Java 21 mais que le JDK 17 est installé ailleurs, forcez `JAVA_HOME`.
> Exemple Ubuntu : `export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64`

### Démarrage rapide avec `manage.sh` (recommandé)

Le script `manage.sh` lance le backend et le frontend, surveille leurs ports, écrit les journaux
dans `logs/` et les PID dans `.run/` :

```bash
cd military-management
./manage.sh start              # build si nécessaire, puis backend + frontend
./manage.sh status             # PIDs, ports, santé de l'API
./manage.sh logs backend -f    # suivre les journaux du backend
./manage.sh logs frontend      # 80 dernières lignes du front
./manage.sh stop               # arrête les deux serveurs
```

| Commande | Effet |
|---|---|
| `./manage.sh start [--rebuild] [--postgres] [--no-frontend] [--no-backend]` | démarre les serveurs |
| `./manage.sh stop` / `restart` | arrête / redémarre |
| `./manage.sh status` | vérifie les processus, les ports et PostgreSQL |
| `./manage.sh logs [backend\|frontend\|db\|all] [-f]` | consulte les journaux |
| `./manage.sh build [backend\|frontend\|all]` | construit le jar / le front |
| `./manage.sh test [backend\|frontend\|all]` | lance Maven Surefire / Karma |
| `./manage.sh db [up\|down\|reset\|logs\|psql]` | gère PostgreSQL via Docker |
| `./manage.sh clean` | arrête tout et supprime les artefacts |

Comptes de démonstration créés au démarrage (mots de passe hachés en BCrypt) :

| Identifiant | Mot de passe | Rôle |
|---|---|---|
| `admin` | `Admin@2026` | ADMIN |
| `officier` | `Officier@2026` | OFFICIER |

L’interface s’ouvre sur <http://localhost:4200> et redirige vers `/login` tant qu’aucun JWT
valide n’est présent.

### Backend seul (port 8080)

```bash
cd military-management/backend
mvn spring-boot:run
```

La base **H2 en mémoire** est créée au démarrage et remplie automatiquement avec 3 bases,
5 unités, 11 militaires et 5 missions. Aucune installation de base de données n’est nécessaire.

- API : <http://localhost:8080/api/personnel> (401 sans jeton : c’est normal)
- Login : `POST http://localhost:8080/api/auth/login`
- Console H2 : <http://localhost:8080/h2-console> (JDBC URL : `jdbc:h2:mem:military`, user `sa`, sans mot de passe)

Tests :

```bash
cd military-management/backend
mvn test
```

### Frontend seul (port 4200)

Dans un second terminal :

```bash
cd military-management/frontend
npm install
npm start
```

Ouvrir <http://localhost:4200>. Le serveur de développement proxifie `/api` vers
`http://localhost:8080` grâce à `frontend/proxy.conf.json` : aucun problème de CORS en local.

Build de production :

```bash
npm run build
```

---

## 2. Ce que le projet démontre (et où le regarder)

### POO — les 4 piliers

| Pilier | Explication simple | Fichier |
|---|---|---|
| **Encapsulation** | Les champs sont privés ; on change l’état uniquement par des méthodes qui vérifient les règles (`Base.rename`, `Mission.start`). | `domain/Base.java`, `domain/Mission.java` |
| **Abstraction** | On dépend d’un contrat, pas d’une classe concrète (`MissionAssignable`, `PromotionPolicy`). | `oop/` |
| **Héritage** | `Soldier` et `Officer` réutilisent l’état commun de `Personnel` et ajoutent leurs spécificités. | `domain/Personnel.java`, `Soldier.java`, `Officer.java` |
| **Polymorphisme** | Le même appel `monthlyAllowance()` produit un calcul différent selon la sous-classe ; deux politiques de promotion interchangeables. | `domain/`, `oop/StandardPromotionPolicy.java`, `oop/WartimePromotionPolicy.java` |

`Personnel` est une **classe abstraite** : un « militaire générique » n’existe pas. Elle impose
`category()` et `monthlyAllowance()` aux sous-classes, et utilise l’héritage JPA `JOINED`.

### IoC et injection de dépendances

- Tous les services sont des beans Spring (`@Service`) injectés par **constructeur**.
- Les contrôleurs dépendent des **interfaces** (`PersonnelService`), pas des implémentations.
- Spring injecte **toutes** les implémentations de `PromotionPolicy` dans une
  `Map<String, PromotionPolicy>` : on choisit la stratégie par son nom de bean
  (`standardPromotionPolicy` ou `wartimePromotionPolicy`) sans modifier le service.

```java
// PersonnelServiceImpl
private final Map<String, PromotionPolicy> promotionPolicies;

public PersonnelServiceImpl(..., Map<String, PromotionPolicy> promotionPolicies) {
    this.promotionPolicies = promotionPolicies;
}
```

### DTO

Les entités JPA ne sortent **jamais** de l’API. Les contrôleurs renvoient des `record` :

- entrée : `PersonnelCreateRequest`, `MissionRequest`… avec validation Jakarta (`@NotBlank`, `@Pattern`…) ;
- sortie : `PersonnelSummaryResponse`, `PersonnelResponse`, `MissionSummaryResponse`… ;
- pagination : `PageResponse<T>`, indépendante de Spring Data ;
- erreurs : `ApiError`, structure unique pour tout le front.

Bénéfices : pas de fuite de champs sensibles, pas de boucle JSON, pas de lazy loading pendant la
sérialisation, et un contrat d’API stable même si le modèle de persistance évolue.

### Exceptions : checked, unchecked, handler global

**Non vérifiées** (`RuntimeException`) — plutôt des erreurs d’usage ou de règle métier :

- `ResourceNotFoundException` → HTTP 404
- `DuplicateResourceException` / `DuplicateMatriculeException` → HTTP 409
- `BusinessRuleException` → HTTP 409
- `InvalidRequestException` → HTTP 400

**Vérifiée** (`extends Exception`) — échec attendu, déclaré dans le contrat :

- `ReportGenerationException` → HTTP 422

`web/GlobalExceptionHandler.java` (`@RestControllerAdvice`) traduit tout en `ApiError` :
validation champ par champ, JSON illisible, conflit d’optimistic locking, erreur inattendue (500).
Aucune stack trace n’est exposée au client. Les échecs de connexion y sont aussi traduits en
HTTP 401 JSON.

### Sécurité : JWT, Spring Security, login/logout

L’API est **stateless** : aucune session HTTP, aucun cookie. Chaque requête porte
`Authorization: Bearer <jwt>`. Spring Security valide la signature et l’expiration avant d’appeler
le contrôleur.

| Élément | Fichier |
|---|---|
| Chaîne de filtres, CORS, encodeur BCrypt | `security/SecurityConfig.java` |
| Génération et signature du JWT (HS256) | `security/JwtTokenService.java` |
| Validation personnalisée (jeton révoqué) | `security/RevokedTokenValidator.java` |
| Liste de révocation en mémoire (`jti`) | `security/TokenBlacklistService.java` |
| Utilisateur ↔ `UserDetails` | `security/AppUserDetailsService.java` |
| Comptes de démonstration | `security/DemoUserInitializer.java` |
| Login / logout / profil | `web/AuthController.java`, `service/impl/AuthServiceImpl.java` |

```java
http
    .csrf(AbstractHttpConfigurer::disable)                 // pas de cookie de session
    .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
    .authorizeHttpRequests(auth -> auth
        .requestMatchers("/api/auth/login").permitAll()    // seul endpoint public
        .requestMatchers("/api/**").authenticated())
    .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()));
```

Points à savoir raconter :

- **Mot de passe** : jamais stocké en clair, uniquement un hash **BCrypt** (lent et salé). En cas
  d’échec, la réponse est toujours le même 401 générique : on ne révèle pas si le compte existe.
- **JWT** : `header.payload.signature`, signé en HMAC-SHA256. Le payload est lisible par tous : on
  n’y met que `sub`, `iss`, `exp`, `jti`, `name` et `roles`.
- **Logout immédiat** : un JWT signé reste valide jusqu’à `exp`. Pour déconnecter réellement, on
  mémorise son `jti` dans `TokenBlacklistService` jusqu’à l’expiration ; le validateur refuse
  ensuite ce jeton. En production multi-instances, cette liste irait dans Redis ou en base.
- **Rôles** : `ADMIN` et `OFFICIER`. `JwtAuthenticationConverter` lit la revendication `roles` et
  crée les autorités Spring (`ROLE_ADMIN`, `ROLE_OFFICIER`).
- **CORS** : géré par Spring Security (`CorsConfigurationSource`) pour s’appliquer aussi aux
  réponses d’erreur 401/403. En local, le proxy Angular rend le CORS inutile.
- **Erreurs** : `RestAuthenticationEntryPoint` (401) et `RestAccessDeniedHandler` (403) écrivent le
  même format `ApiError` que le reste de l’API.

Côté Angular :

- `core/services/auth.service.ts` conserve la session dans `localStorage` et l’expose via des
  signals (`session`, `user`, `isAuthenticated`) ;
- `core/http/auth.interceptor.ts` ajoute l’en-tête Bearer et, sur un 401, nettoie la session puis
  redirige vers `/login?expired=1` ;
- `core/guards/auth.guard.ts` protège les routes (`authGuard`) et empêche de revenir sur le login
  quand on est déjà connecté (`guestGuard`) ;
- l’écran `/login` affiche les comptes de démo et les erreurs renvoyées par l’API.

> **Version** : Spring Boot 4.2 embarque **Spring Security 7.2**, pas 6.x. La configuration
> utilisée est la DSL lambda moderne (`SecurityFilterChain`, `authorizeHttpRequests`,
> `oauth2ResourceServer`), compatible avec les exemples Spring Security 6 que l’on trouve en ligne.


### JPA : EAGER, LAZY et N+1

| Relation | Chargement | Pourquoi |
|---|---|---|
| `Unit.base` | **EAGER** | La base est presque toujours affichée ; une jointure suffit. |
| `Mission.unit` | **EAGER** | Le nom de l’unité apparaît dans toutes les listes. |
| `Personnel.unit` | **LAZY** | Charger 500 militaires ne doit pas charger 500 unités. |
| `Mission.assignedPersonnel` | **LAZY** | Collection potentiellement grande, utile seulement sur le détail. |
| `Personnel.missions`, `Personnel.skills` | **LAZY** | Collections rarement nécessaires sur une liste. |

Le problème N+1 est évité de deux façons :

1. **projections SQL** pour les listes (`UnitRepository.findAllSummaries()`,
   `MissionRepository.findAllSummaries()`) : on lit directement les compteurs ;
2. **`@EntityGraph`** pour les fiches détaillées (`findDetailedById`), qui charge explicitement
   l’unité, la base, les compétences ou le personnel affecté.

Chaque entité porte aussi un champ `@Version` (verrouillage optimiste) : deux modifications
concurrentes produisent un HTTP 409 au lieu d’un écrasement silencieux.

### Structures de données

Le projet s’appuie sur le **Java Collections Framework**, dont voici la hiérarchie complète :

![Hiérarchie du Java Collections Framework](./javaCollections.jpeg)

**Légende du schéma** : rouge = **interface**, violet = **classe**, trait plein = *implements*,
trait pointillé = *extends*. Autrement dit, les nœuds rouges sont les contrats et les nœuds violets
sont les implémentations concrètes que l’on instancie avec `new`.

Le framework se lit comme **deux arbres séparés**, et c’est le point le plus important à expliquer :

- **Arbre `Collection`** — des éléments individuels. `Iterable` (contrat « parcourable avec
  `for-each` ») → `Collection` (ajout, suppression, taille) → trois familles :
  - `List` : ordonnée, doublons autorisés, accès par index ;
  - `Queue` : pensé pour l’ordre de traitement, avec `Deque` pour les deux extrémités ;
  - `Set` : unicité, pas d’index, avec `SortedSet` pour l’ordre trié.
- **Arbre `Map`** — des paires clé → valeur. Il **n’hérite pas** de `Collection` (ce n’est pas une
  suite d’éléments, mais une association), d’où sa racine distincte ; `SortedMap` ajoute l’ordre
  sur les clés.

Les implémentations concrètes se rattachent chacune à une de ces familles :

| Branche | Implémentations | Dans le projet (et pourquoi) |
|---|---|---|
| `List` | `ArrayList`, `LinkedList`, (`Vector`, `Stack`) | `ArrayList` : liste par défaut, accès par index. `LinkedList` : patrouille, ajout/retrait en tête et queue. |
| `Queue` | `PriorityQueue`, `Deque` → `ArrayDeque` | `PriorityQueue` : mission critique extraite d’abord. `ArrayDeque` : file FIFO des missions. |
| `Set` | `HashSet`, `LinkedHashSet`, `SortedSet` → `TreeSet` | `HashSet` : unicité des compétences. `LinkedHashSet` : unicité + ordre d’insertion. |
| `Map` | `HashMap`, `LinkedHashMap`, (`Hashtable`) | `HashMap` : index par matricule, recherche O(1). `LinkedHashMap` : réponse ordonnée stable. |
| `SortedMap` | `TreeMap` | Effectifs triés par grade. |

`Vector`, `Stack` et `Hashtable` figurent sur le schéma mais sont **historiques** : synchronisés et
plus lents, on leur préfère `ArrayList`, `ArrayDeque` et `HashMap`. Le projet ne les utilise pas, et
`TreeSet` n’apparaît pas non plus (on garde `HashSet`/`LinkedHashSet` pour les compétences).

L’endpoint `GET /api/demo/structures` construit réellement chaque structure, puis l’explique :

- `ArrayList` : la liste par défaut, accès par index ;
- `LinkedList` : file de patrouille, ajout en tête/queue ;
- `HashSet` : unicité des compétences ;
- `LinkedHashSet` : unicité + ordre d’insertion ;
- `HashMap` : index par matricule ;
- `TreeMap` : effectifs triés par grade ;
- `ArrayDeque` : file FIFO des missions ;
- `PriorityQueue` : la mission la plus prioritaire sort en premier.

Règle de choix résumée : `ArrayList` par défaut, `HashSet` pour l’unicité, `HashMap` pour une
recherche par clé, `TreeMap` pour un ordre trié, `ArrayDeque` pour une file, `PriorityQueue` pour un
ordre de priorité.

L’endpoint `GET /api/demo/oop` produit les explications des 4 piliers avec des exemples calculés
sur les données réelles.

### Angular 19

L’onglet **Angular 19** de `/concepts` suit le même format que les autres chapitres : un parcours en
4 étapes (route lazy → composant standalone → signals → intercepteurs), puis 6 cartes cliquables
dont l’explication détaillée et le schéma s’ouvrent dans une popup.

| Concept | Ce que le projet démontre |
|---|---|
| **Standalone & lazy loading** | Aucun NgModule ; chaque écran est un composant standalone chargé par `loadComponent`, derrière `authGuard`. |
| **Signals & computed** | `signal()` pour l’état, `computed()` pour les valeurs dérivées, `OnPush` pour ne vérifier que les vues concernées. |
| **Control flow intégré** | `@if` / `@for` / `@empty` dans les templates, avec `track` et `@empty` pour les listes. |
| **Formulaires réactifs** | `FormBuilder` + `Validators` typés, erreurs de l’API affichées champ par champ via `fieldErrors`. |
| **Intercepteurs HTTP fonctionnels** | `authInterceptor` ajoute `Authorization: Bearer`, `errorInterceptor` centralise les toasts ; un 401 nettoie la session. |
| **Modèles TypeScript & DTO** | Les interfaces de `core/models/` reprennent les DTO du backend, jamais les entités JPA. |

Autres points transverses :

- routes **lazy** (`loadComponent`) protégées par des **guards** fonctionnels (`authGuard`, `guestGuard`) ;
- session **JWT** (login, logout, profil) et affichage de l’utilisateur connecté ;
- **parcours animé « code exécuté »** sur les trois écrans métier : après chaque opération réussie — créer, lire, modifier, supprimer, mais aussi activer/désactiver et promouvoir un militaire, affecter/retirer du personnel et démarrer, terminer ou annuler une mission — une fenêtre rejoue le code réellement exécuté, du formulaire Angular jusqu’à la requête JPA, avec l’explication de chaque étape, la navigation pas à pas, pause/reprise et barre de progression ;
  - `WorkflowService` (`shared/workflow/workflow.service.ts`) porte la trace courante ; chaque écran appelle simplement `workflow.show(trace)` dans sa réponse de succès (jamais en cas d’erreur) ;
  - l’hôte `app-execution-workflow`, monté une seule fois dans le shell (`app.component.html`), ouvre la boîte de dialogue et gère l’auto-avance ;
  - les traces sont construites dans `shared/workflow/steps/` (`personnel.steps.ts`, `unit.steps.ts`, `mission.steps.ts`) avec les valeurs renvoyées par l’API : le parcours montre ce qui vient de se passer, pas un exemple générique ;
- **modèles TypeScript** alignés sur les DTO du backend ;
- design system SCSS sobre (olive/sable) réutilisé par tous les écrans.

Écrans disponibles :

| Route | Rôle |
|---|---|
| `/login` | connexion (JWT), comptes de démonstration |
| `/dashboard` | indicateurs, composition, dernières missions |
| `/personnel` | CRUD, recherche, tri, pagination, promotion, activation |
| `/units` | unités, bases, effectifs, création / consultation / édition / suppression |
| `/missions` | CRUD, cycle de vie complet, affectation de personnel |
| `/concepts` | guide interactif : POO, IoC, JPA, exceptions, sécurité, structures, Angular |

---

## 3. API REST

Toutes les routes `/api/**` exigent `Authorization: Bearer <jwt>`, sauf `POST /api/auth/login`.

| Méthode | URL | Description |
|---|---|---|
| POST | `/api/auth/login` | **public** — renvoie `{ accessToken, tokenType, expiresIn, expiresAt, user }` |
| POST | `/api/auth/logout` | révoque le jeton courant (HTTP 204) |
| GET | `/api/auth/me` | profil de l’utilisateur connecté |
| GET | `/api/personnel?page=0&size=10&sort=lastName,asc&unitId=&search=` | liste paginée |
| GET | `/api/personnel/{id}` | fiche détaillée |
| POST | `/api/personnel` | création (soldat ou officier) |
| PUT | `/api/personnel/{id}` | mise à jour |
| POST | `/api/personnel/{id}/promote?policy=standardPromotionPolicy` | promotion |
| PATCH | `/api/personnel/{id}/active?active=false` | activation/désactivation |
| DELETE | `/api/personnel/{id}` | suppression |
| GET | `/api/bases` · `/api/units` | référentiels |
| GET | `/api/missions` · `/api/missions/{id}` | liste / détail |
| POST | `/api/missions/{id}/assign` | affecter `{ "personnelIds": [1, 2] }` |
| DELETE | `/api/missions/{id}/assign/{personnelId}` | retirer une affectation |
| POST | `/api/missions/{id}/start` · `/complete` · `/cancel` | transitions de statut |
| GET | `/api/reports/units/{id}` | rapport texte (exception vérifiée) |
| GET | `/api/demo/oop` · `/api/demo/structures` | contenus pédagogiques |

Exemple de validation :

```bash
curl -i -X POST http://localhost:8080/api/personnel \
  -H 'Content-Type: application/json' \
  -d '{"matricule":"BAD","firstName":"","lastName":"","rank":"SOLDAT","baseSalary":-5,"unitId":null,"type":"SOLDAT"}'
```

Réponse : HTTP 400 avec `fieldErrors` détaillant chaque champ.

Exemple de parcours authentifié :

```bash
# 1. Login : récupère un jeton (valable 8 h)
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"Admin@2026"}' | jq -r .accessToken)

# 2. Appel protégé
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/personnel

# 3. Logout : le jeton est révoqué immédiatement
curl -X POST -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/auth/logout

# 4. Le même jeton renvoie désormais 401
curl -i -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/auth/me
```

---

## 4. Structure du dépôt

```text
military-management/
├── manage.sh              start/stop/status/logs/build/test/db
├── docker-compose.yml     PostgreSQL 16 (profil postgres)
├── backend/
│   ├── pom.xml
│   └── src/main/java/com/military/management/
│       ├── domain/          entités JPA + enums (Personnel abstraite, Soldier, Officer…)
│       ├── oop/             interfaces et stratégies (MissionAssignable, PromotionPolicy)
│       ├── repository/      Spring Data JPA, projections, EntityGraph
│       ├── dto/             records d’entrée/sortie, pagination, erreurs, auth
│       ├── mapper/          entité → DTO
│       ├── service/         interfaces + implémentations (dont AuthService)
│       ├── security/        Spring Security, JWT, BCrypt, révocation, comptes de démo
│       ├── web/             contrôleurs REST (dont AuthController) + GlobalExceptionHandler
│       ├── config/          seeder de démonstration
│       └── exception/       checked et unchecked
├── frontend/
│   ├── proxy.conf.json
│   └── src/app/
│       ├── core/            modèles, services HTTP, intercepteurs, guards
│       ├── features/        auth, dashboard, personnel, units, missions, concepts
│       ├── shared/          toast
│       └── styles.scss      design system
└── docs/
    └── QUESTIONS-ENTRETIEN.md
```

---

## 5. PostgreSQL (optionnel)

Par défaut, le projet utilise H2 : rien à installer. Le profil **`postgres`** sert à démontrer une
vraie base relationnelle, avec le seeder actif pour garder la démo utilisable.

```bash
# Démarre PostgreSQL 16 (docker compose) puis le backend en profil postgres
./manage.sh start --postgres

# Vérifier la base
./manage.sh db psql          # psql -U military -d military
./manage.sh logs db          # journaux du conteneur
./manage.sh stop             # arrête backend + frontend
./manage.sh db down          # arrête PostgreSQL (les données restent dans le volume)
```

Équivalent manuel :

```bash
docker compose up -d postgres

cd backend
SPRING_PROFILES_ACTIVE=postgres \
DB_URL=jdbc:postgresql://localhost:5432/military \
DB_USER=military \
DB_PASSWORD=military \
mvn spring-boot:run
```

| Profil | Base | `ddl-auto` | Seeder |
|---|---|---|---|
| *(défaut)* | H2 en mémoire | `create-drop` | actif |
| `postgres` | PostgreSQL | `update` | actif (`APP_SEED_ENABLED=false` pour couper) |
| `prod` | PostgreSQL | `update` | désactivé |

### Configuration de production (Render et Docker Compose)

Le backend charge automatiquement `application-prod.yml` quand `SPRING_PROFILES_ACTIVE=prod`.
`docker-compose.prod.yml` construit les images Docker Hub et démarre PostgreSQL localement;
`backend/.env.prod` configure le backend, `postgres/.env.prod` initialise PostgreSQL, et
`frontend/.env.prod` donne à Nginx l’URL interne du backend. Les fichiers réels sont ignorés par
Git et les contextes Docker. Des modèles sans secrets sont disponibles dans les fichiers
`.env.prod.example` correspondants.

Pour construire puis pousser les images :

```bash
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml push backend frontend
```

Le hostname interne PostgreSQL Render ne fonctionne que depuis un service Render dans la même
région. Dans Render, `render.yaml` configure l’hostname interne en région Frankfurt; renseignez
`DB_USER` et `DB_PASSWORD` dans les paramètres du service backend. Le frontend ne reçoit que
`API_BASE_URL`, jamais les identifiants PostgreSQL.
Vous pouvez aussi fournir directement `DB_URL` avec une URL JDBC au format
`jdbc:postgresql://HOST:5432/DATABASE?sslmode=require`; cette variable est prioritaire sur
`DB_HOST`, `DB_PORT` et `DB_NAME`.

En vraie production, on utiliserait plutôt **Flyway** ou **Liquibase** pour versionner le schéma,
et les identifiants/mots de passe viendraient de variables d’environnement ou d’un coffre-fort.
Le secret JWT se surcharge avec `JWT_SECRET` (clé Base64 de 256 bits minimum).

---

## 6. Scénario d’entretien : raconter le projet en 3 minutes

1. **Le domaine** : une base contient des unités, une unité contient du personnel, une mission
   affecte du personnel. `Personnel` est abstraite, avec deux sous-classes concrètes.
2. **La POO** : encapsulation des invariants, héritage JOINED, polymorphisme du calcul de solde,
   abstraction via `MissionAssignable` et `PromotionPolicy`.
3. **Spring** : IoC par constructeur, services derrière des interfaces, stratégies injectées en Map.
4. **La persistance** : EAGER pour les référentiels courts, LAZY pour les collections, projections
   et `@EntityGraph` pour éviter le N+1, `@Version` pour le verrouillage optimiste.
5. **La sécurité** : API stateless, `AuthenticationManager` + BCrypt au login, JWT signé HS256,
   filtre Bearer, rôles, logout par révocation du `jti`, front avec intercepteur et guards.
6. **L’API** : DTO records, validation Jakarta, handler global, codes HTTP cohérents.
7. **Le front** : Angular standalone, lazy routes, signals, formulaires réactifs, intercepteurs.
8. **La démo** : `./manage.sh start`, se connecter avec `admin / Admin@2026`, puis ouvrir
   `/concepts` pour les explications vivantes.

---

## 7. Notes techniques

- Spring Boot 4 utilise **Jackson 3** (`tools.jackson`) : les clés de configuration Jackson 2
  comme `spring.jackson.serialization.write-dates-as-timestamps` ne sont plus valides.
- Spring Boot **4.2** embarque **Spring Security 7.2** (et non 6.x). La DSL lambda employée est la
  même que celle montrée dans les tutoriels Spring Security 6.
- `spring.jpa.open-in-view=false` : aucune session ouverte pendant la sérialisation JSON. Les
  données nécessaires doivent être chargées explicitement (bonne pratique, erreurs plus visibles).
- Le tri est validé par une **liste blanche** dans `PersonnelServiceImpl` : impossible d’injecter
  un champ arbitraire dans `ORDER BY`.
- Le matricule doit respecter `MIL-1234`, le code mission est stable, les transitions de statut
  sont contrôlées par l’entité `Mission`, pas par le contrôleur.
- Les comptes de démonstration et le secret JWT sont prévus pour un poste local. En production :
  `APP_SECURITY_DEMO_USERS_ENABLED=false`, `JWT_SECRET` fort, HTTPS obligatoire, et révocation
  partagée (Redis/DB) si plusieurs instances.

Les données sont entièrement fictives. Projet pédagogique, avec authentification JWT de démonstration.
