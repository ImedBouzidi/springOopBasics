import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/**
 * Ajoute le JWT à chaque appel API et gère l'expiration.
 *
 * <p>Deux responsabilités, un seul endroit : les composants n'ont jamais à
 * manipuler l'en-tête {@code Authorization}. Si le serveur répond 401 sur un
 * endpoint protégé, on nettoie la session et on renvoie vers la page de login.</p>
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const token = auth.token();
  const isLoginRequest = req.url.includes('/api/auth/login');

  const authenticatedRequest = token && !isLoginRequest
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authenticatedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isLoginRequest && !environment.demoMode) {
        auth.clear();
        router.navigate(['/login'], { queryParams: { expired: '1' } });
      }
      return throwError(() => error);
    })
  );
};
