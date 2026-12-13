# Fiche de révision — entretien Java Full Stack junior

Chaque réponse tient en quelques phrases et renvoie à un fichier du projet. Objectif : pouvoir
raconter le projet sans réciter, en s’appuyant sur des exemples concrets.

---

## POO

**1. Les quatre piliers de la POO ?**
- *Encapsulation* : champs privés + méthodes qui protègent les invariants (`Personnel.updateIdentity`).
- *Abstraction* : exposer un contrat simple et cacher les détails (`MissionAssignable`).
- *Héritage* : `Soldier` et `Officer` héritent de `Personnel`.
- *Polymorphisme* : `monthlyAllowance()` change de comportement selon la sous-classe réelle.

**2. Interface ou classe abstraite ?**
Une interface décrit un **rôle** sans état, partageable par des classes sans lien de parenté
(`PromotionPolicy`). Une classe abstraite **partage du code** et de l’état entre une famille de
classes (`Personnel`). Ici, les deux sont utilisés.

**3. Pourquoi `Personnel` est-elle abstraite ?**
Parce qu’un « personnel générique » n’existe pas : c’est forcément un soldat ou un officier. La
classe abstraite factorise l’état commun et impose `category()` + `monthlyAllowance()`.

**4. Surcharge vs redéfinition (overloading vs overriding) ?**
Surcharge : même nom, paramètres différents, dans la même classe. Redéfinition : même signature,
comportement différent dans une sous-classe (`Soldier.monthlyAllowance()`).

**5. À quoi sert `final` sur un champ ?**
À empêcher la réaffectation de la référence. Les dépendances injectées sont `final` : une seule
affectation dans le constructeur, donc un état cohérent.

---

## Spring / IoC

**6. Qu’est-ce que l’IoC ?**
L’inversion de contrôle : ce n’est plus le code métier qui crée ses dépendances, c’est le conteneur
Spring. On déclare « j’ai besoin de ceci » dans le constructeur, Spring fournit l’instance.

**7. Pourquoi l’injection par constructeur plutôt que par champ ?**
Dépendances obligatoires, champs `final`, testabilité sans Spring (on passe des mocks au
constructeur), pas de dépendance cachée.

**8. Singleton Spring, danger ?**
Un bean est unique par défaut. Il doit donc être **sans état** : pas de champ modifié pendant une
requête. Les services de ce projet respectent cette règle.

**9. Comment choisir entre deux implémentations d’une interface ?**
`@Primary` désigne celle par défaut. Sinon on injecte une `Map<String, PromotionPolicy>` et on
sélectionne par nom de bean (`standardPromotionPolicy`, `wartimePromotionPolicy`).

**10. `@Component`, `@Service`, `@Repository`, `@Controller` ?**
Même idée (un bean), intentions différentes : service métier, accès aux données, couche web.
`@RestController` = `@Controller` + réponse sérialisée en JSON.

---

## JPA / Hibernate

**11. EAGER vs LAZY ?**
EAGER charge la relation immédiatement (souvent une jointure). LAZY charge un proxy et ne déclenche
la requête qu’au premier accès. EAGER pour les référentiels courts et souvent affichés, LAZY pour
les collections potentiellement grandes.

**12. Le problème N+1 ?**
Une requête pour la liste, puis une requête par élément pour une relation. Solution :
`@EntityGraph` ou une projection SQL qui joint les colonnes utiles.

**13. `LazyInitializationException`, pourquoi ?**
On accède à une relation LAZY après la fermeture de la session. Ici `open-in-view=false` : il faut
charger explicitement ce dont on a besoin (`findDetailedById` avec `@EntityGraph`).

**14. Pourquoi ne pas renvoyer les entités JPA dans l’API ?**
Risque de boucle JSON, de fuite de champs, de lazy loading pendant la sérialisation, et couplage
du contrat d’API au schéma de base. D’où les DTO `record`.

**15. `@Version`, à quoi ça sert ?**
Verrouillage optimiste : si deux transactions modifient la même ligne, la seconde échoue
(`ObjectOptimisticLockingFailureException`) au lieu d’écraser la première. Traduit en HTTP 409.

**16. Pourquoi `InheritanceType.JOINED` ?**
Une table commune + une table par sous-classe. Pas de colonnes NULL inutiles, contraintes propres,
mais des jointures en lecture. Alternative : `SINGLE_TABLE` (plus rapide, table plus large).

**17. `mappedBy` ?**
Indique le côté **inverse** d’une relation : la clé étrangère est gérée par l’autre entité. Sans
`mappedBy`, Hibernate créerait une table de jointure en double.

**18. Transactions : où ?**
`@Transactional` sur les services. `readOnly = true` par défaut sur la classe, puis `@Transactional`
simple sur les méthodes d’écriture. Le contrôleur ne gère pas la transaction.

---

## Exceptions

**19. Checked vs unchecked ?**
Checked (`extends Exception`) : le compilateur oblige à gérer ou déclarer. Unchecked
(`extends RuntimeException`) : pas d’obligation ; souvent bug ou règle métier. Ici
`ReportGenerationException` est checked, les autres sont unchecked.

**20. Pourquoi un handler global ?**
Éviter les try/catch répétés, garantir un format d’erreur unique (`ApiError`), choisir le bon code
HTTP (400, 404, 409, 422, 500) et ne jamais exposer la stack trace.

**21. `@RestControllerAdvice` vs `@ControllerAdvice` ?**
`@RestControllerAdvice` combine `@ControllerAdvice` et `@ResponseBody` : les méthodes renvoient
directement du JSON.

---

## Structures de données

**22. ArrayList vs LinkedList ?**
ArrayList : tableau redimensionnable, accès index O(1), ajout en fin amorti O(1). LinkedList :
nœuds chaînés, ajout/retrait aux extrémités O(1), accès index O(n). En pratique, ArrayList par
défaut ; LinkedList pour une file/pile (mais `ArrayDeque` est souvent meilleur).

**23. HashSet vs LinkedHashSet vs TreeSet ?**
HashSet : unicité, pas d’ordre, O(1) moyen. LinkedHashSet : unicité + ordre d’insertion.
TreeSet : trié, O(log n).

**24. HashMap, comment ça marche ?**
`hashCode()` choisit un bucket, `equals()` retrouve la clé. Collision : plusieurs clés dans le même
bucket, `equals` tranche. Complexité moyenne O(1), pire cas O(n) si tout est dans le même bucket.

**25. Quand utiliser une PriorityQueue ?**
Quand on veut toujours extraire l’élément le plus prioritaire sans trier toute la collection.
Insertion et extraction en O(log n). Utilisée pour les missions critiques.

---

## Angular

**26. Composant standalone ?**
Un composant qui déclare ses propres imports, sans NgModule. Angular 19 généralise ce mode.

**27. Signal vs observable ?**
Un signal est une valeur réactive synchrone, parfaite pour l’état local d’un composant. Un
observable gère des flux asynchrones (HTTP, événements). Les deux coexistent : HTTP renvoie un
observable, puis on stocke le résultat dans un signal.

**28. `OnPush` ?**
Angular ne vérifie le composant que lorsque ses entrées changent, qu’un événement local survient ou
qu’un signal/observable utilisé dans le template émet. Moins de travail inutile.

**29. Intercepteur fonctionnel ?**
Une fonction `HttpInterceptorFn` enregistrée via `withInterceptors`. Le projet en enchaîne deux :
`authInterceptor` (ajoute le Bearer, redirige sur 401) puis `errorInterceptor` (toasts d’erreur),
sans classe ni NgModule.

**30. Pourquoi des routes lazy ?**
Pour ne pas télécharger tous les écrans au démarrage. `loadComponent` charge le chunk à la première
navigation.

---

## Questions pièges fréquentes

**31. « Ton code est-il testé ? »**
Oui : 19 tests backend (JUnit 5, Mockito, AssertJ), dont un test d’intégration qui démarre le vrai
serveur et vérifie login → accès protégé → logout → jeton révoqué. Ces tests couvrent aussi les
règles métier, le calcul de solde, les promotions et le cycle de vie des missions. Côté front,
6 specs Karma/Jasmine (composant racine + service d’authentification) et un parcours E2E vérifié au
navigateur.

**32. « Comment éviter les requêtes inutiles ? »**
Projections SQL pour les listes, `@EntityGraph` ciblé pour les détails, LAZY par défaut sur les
collections, et `open-in-view=false` pour rendre les erreurs visibles plutôt que de masquer le
problème.

**33. « Que ferais-tu en production ? »**
Flyway pour le schéma, PostgreSQL, secrets par variables d’environnement (`JWT_SECRET`, mots de
passe DB), HTTPS obligatoire, comptes de démo désactivés, liste de révocation partagée
(Redis/DB) si plusieurs instances, pagination systématique, logs structurés, tests d’intégration,
monitoring et rotation des secrets.

**34. « Pourquoi Spring Boot 4 et Java 17 ? »**
Spring Boot 4 / Spring Framework 7 demandent Java 17 minimum. Le projet compile en `release 17`,
ce qui garantit la compatibilité tout en utilisant les fonctionnalités récentes (records, switch
expressions, text blocks).

---

## Sécurité / JWT

**35. Pourquoi une API stateless ?**
Aucune session serveur, aucun cookie : chaque requête porte un JWT. Plusieurs instances peuvent
valider le même jeton sans stockage partagé, et le serveur ne garde pas d’état par utilisateur.
Contrepartie : le logout doit passer par une liste de révocation.

**36. Comment se déroule le login ?**
`POST /api/auth/login` → `AuthenticationManager` → `AppUserDetailsService` charge le compte →
`BCryptPasswordEncoder` compare la saisie au hash. En cas de succès, `JwtTokenService` signe un
jeton (HS256, 8 h, `jti` unique) et renvoie aussi le profil. En cas d’échec : 401 JSON générique.

**37. Anatomie d’un JWT, et qu’y met-on ?**
`header.payload.signature`. Le payload est seulement encodé en Base64URL, donc **lisible par
tous** : la signature garantit l’intégrité, pas la confidentialité. On y met `sub`, `iss`, `exp`,
`jti`, `name`, `roles` — jamais de mot de passe ni de donnée sensible.

**38. Comment fonctionne le logout si un JWT reste valide ?**
On révoque l’identifiant `jti` du jeton courant dans `TokenBlacklistService` jusqu’à son
expiration. `RevokedTokenValidator`, branché sur le `JwtDecoder`, refuse ensuite ce jeton. Le front
supprime aussi la copie locale et redirige vers `/login`.

**39. BCrypt plutôt qu’un simple SHA-256 ?**
BCrypt est lent (coût configurable) et salé : deux mots de passe identiques produisent deux hashs
différents, ce qui bloque les tables précalculées et ralentit la force brute. On ne peut que
vérifier une saisie, jamais « relire » le mot de passe.

**40. Comment le front protège-t-il les écrans ?**
`authGuard` bloque les routes sans session valide et mémorise `returnUrl` ; `guestGuard` évite de
réafficher le login quand on est connecté. L’intercepteur ajoute le Bearer à chaque appel et, sur
401, efface la session puis redirige vers `/login?expired=1`.

**41. Spring Security 6 ou 7 ?**
Spring Boot 4.2 embarque **Spring Security 7.2**. La DSL lambda utilisée
(`SecurityFilterChain`, `authorizeHttpRequests`, `oauth2ResourceServer`, `sessionCreationPolicy`)
est celle montrée dans les tutoriels Spring Security 6, avec quelques classes déplacées de paquet
(ex. `DelegatingOAuth2TokenValidator` dans `org.springframework.security.oauth2.core`).
