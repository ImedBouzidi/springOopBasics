import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/**
 * Protège les écrans applicatifs. Si l'utilisateur n'a pas de jeton valide,
 * on mémorise l'URL demandée pour l'y renvoyer après connexion.
 * En mode démo, tous les écrans sont librement accessibles.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  if (environment.demoMode) {
    return true;
  }
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/**
 * Empêche un utilisateur déjà connecté de revenir sur la page de login.
 * En mode démo, /login redirige toujours vers le tableau de bord.
 */
export const guestGuard: CanActivateFn = () => {
  if (environment.demoMode) {
    return inject(Router).createUrlTree(['/dashboard']);
  }
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isAuthenticated() ? router.createUrlTree(['/dashboard']) : true;
};
