import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification.service';
import { extractApiError } from './api-error.util';

/**
 * Intercepteur fonctionnel Angular 19.
 *
 * <p>Il centralise l'affichage des erreurs : les composants n'ont pas à
 * répéter un `catchError` pour chaque appel HTTP. Ils peuvent malgré tout
 * gérer localement les erreurs de validation champ par champ.</p>
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notifications = inject(NotificationService);
  // Le login affiche son erreur en ligne : pas de toast redondant.
  const silent = req.url.includes('/api/auth/login');

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && !silent) {
        const apiError = extractApiError(error);
        if (apiError) {
          const fieldCount = Object.keys(apiError.fieldErrors ?? {}).length;
          notifications.error(
            fieldCount > 0
              ? `${apiError.message} — corrigez les champs indiqués.`
              : apiError.message
          );
        } else if (error.status === 0) {
          notifications.error('Serveur Spring Boot injoignable (port 8080).');
        } else {
          notifications.error(`Erreur HTTP ${error.status}`);
        }
      }
      return throwError(() => error);
    })
  );
};
