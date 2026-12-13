import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

/**
 * Routes lazy : chaque écran est un composant standalone chargé à la demande.
 * Le navigateur ne télécharge pas tout le front au premier affichage.
 *
 * <p>{@code authGuard} bloque les écrans applicatifs tant qu'aucun JWT valide
 * n'est présent. {@code guestGuard} évite de réafficher le login quand la
 * session est déjà active.</p>
 */
export const routes: Routes = [
  {
    path: 'login',
    title: 'Connexion · Command Center',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login.component').then(m => m.LoginComponent)
  },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Tableau de bord · Command Center',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'personnel',
    title: 'Personnel · Command Center',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/personnel/personnel.component').then(m => m.PersonnelComponent)
  },
  {
    path: 'units',
    title: 'Unités · Command Center',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/units/units.component').then(m => m.UnitsComponent)
  },
  {
    path: 'missions',
    title: 'Missions · Command Center',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/missions/missions.component').then(m => m.MissionsComponent)
  },
  {
    path: 'concepts',
    title: 'Concepts · Command Center',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/concepts/concepts.component').then(m => m.ConceptsComponent)
  },
  { path: '**', redirectTo: 'dashboard' }
];
