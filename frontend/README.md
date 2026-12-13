# Frontend — Command Center (Angular 19)

Interface standalone de démonstration : connexion JWT, tableau de bord, personnel, unités,
missions et guide pédagogique interactif.

## Démarrage

```bash
npm install
npm start          # http://localhost:4200
npm run build      # build de production dans dist/frontend
npx ng test --watch=false --browsers=ChromeHeadless   # tests Karma
```

Le serveur de développement proxifie `/api` vers `http://localhost:8080`
(configuration : `proxy.conf.json`). Le backend Spring Boot doit donc être lancé.

Comptes de démonstration : `admin / Admin@2026` (ADMIN) et `officier / Officier@2026` (OFFICIER).

## Architecture

```text
src/app/
├── core/
│   ├── guards/      authGuard (session requise) + guestGuard (login)
│   ├── http/        intercepteurs : Bearer JWT / 401, toasts d'erreur
│   ├── models/      interfaces TypeScript alignées sur les DTO backend (dont auth)
│   └── services/    services HTTP (auth, personnel, unités, bases, missions, démo)
├── features/
│   ├── auth/        écran de connexion
│   ├── dashboard/   indicateurs et activité
│   ├── personnel/   CRUD, pagination, tri, promotion
│   ├── units/       unités et bases
│   ├── missions/    cycle de vie et affectations
│   └── concepts/    guide POO / IoC / JPA / exceptions / sécurité / structures / Angular
├── shared/          toast de notifications
├── app.routes.ts    routes lazy protégées
└── styles.scss      design system global
```

## Authentification

1. `AuthService` appelle `POST /api/auth/login` et stocke la réponse dans `localStorage`
   (clé `cc.session`) ; l’état est exposé via des signals.
2. `authInterceptor` ajoute `Authorization: Bearer <jwt>` à chaque appel `/api`.
3. Sur un 401, il efface la session et redirige vers `/login?expired=1`.
4. Le bouton « Déconnexion » appelle `POST /api/auth/logout` (révocation du jeton côté serveur)
   puis nettoie la session locale, même si l’appel échoue.
5. `authGuard` bloque les écrans applicatifs et mémorise l’URL demandée (`returnUrl`).

Un seul `<router-outlet>` est monté dans `AppComponent` : la coquille (sidebar, topbar) apparaît
seulement quand la session est active. Cela évite de réactiver l’écran protégé — et donc de
relancer des appels API sans jeton — au moment du logout.

## Choix techniques

- Angular 19 standalone, aucun NgModule.
- Signals + `computed` + `ChangeDetectionStrategy.OnPush`.
- Control flow intégré (`@if`, `@for`, `@empty`).
- Formulaires réactifs typés, erreurs de validation backend affichées champ par champ.
- Intercepteurs HTTP fonctionnels : jeton JWT puis toasts d’erreur.
- Routes chargées à la demande (`loadComponent`) et protégées par des guards fonctionnels.

Voir le `README.md` à la racine du dépôt pour les explications pédagogiques complètes.
