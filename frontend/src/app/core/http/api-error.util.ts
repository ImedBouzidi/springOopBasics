import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models/common.model';

/** Transforme une erreur HTTP en ApiError si le backend a répondu au bon format. */
export function extractApiError(error: unknown): ApiError | null {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    const candidate = error.error as Partial<ApiError>;
    if (typeof candidate.message === 'string' && typeof candidate.status === 'number') {
      return candidate as ApiError;
    }
  }
  return null;
}

/** Message lisible à afficher dans un toast ou un encart. */
export function humanizeHttpError(error: unknown): string {
  const apiError = extractApiError(error);
  if (apiError) {
    const fieldCount = Object.keys(apiError.fieldErrors ?? {}).length;
    return fieldCount > 0
      ? `${apiError.message} (${fieldCount} champ${fieldCount > 1 ? 's' : ''} à corriger)`
      : apiError.message;
  }
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Le serveur Spring Boot est injoignable. Vérifiez qu\'il écoute sur le port 8080.';
    }
    return `Erreur HTTP ${error.status}`;
  }
  return 'Une erreur inattendue est survenue.';
}
