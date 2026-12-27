import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { createDemoSession } from '../demo-session';
import { AuthSession, LoginRequest } from '../models/auth.model';

const STORAGE_KEY = 'cc.session';

/**
 * État d'authentification du front.
 *
 * <p>Le jeton est conservé dans {@code localStorage} pour survivre à un
 * rechargement de page. Il est exposé via un signal : le shell et les guards
 * réagissent immédiatement à une connexion ou déconnexion.</p>
 *
 * <p>En mode démo ({@code environment.demoMode}, activé dans le build de
 * production), une session fictive permanente est utilisée : pas de login, pas
 * de jeton, pas de redirection vers /login.</p>
 *
 * <p>Un JWT n'est pas chiffré : ne jamais y stocker de données sensibles. Ici
 * il ne contient que l'identifiant, le nom et le rôle.</p>
 */
@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly http = inject(HttpClient);

  private readonly sessionSignal = signal<AuthSession | null>(
    environment.demoMode ? createDemoSession() : this.readStoredSession()
  );

  readonly session = this.sessionSignal.asReadonly();
  readonly user = computed(() => this.sessionSignal()?.user ?? null);
  readonly token = computed(() => this.sessionSignal()?.accessToken ?? null);

  readonly isAuthenticated = computed(() => {
    if (environment.demoMode) {
      return true;
    }
    const session = this.sessionSignal();
    return !!session && new Date(session.expiresAt).getTime() > Date.now();
  });

  login(request: LoginRequest): Observable<AuthSession> {
    if (environment.demoMode) {
      return of(createDemoSession());
    }
    return this.http.post<AuthSession>('/api/auth/login', request).pipe(
      tap(session => this.persist(session)),
      map(session => session)
    );
  }

  /**
   * Révoque le jeton côté serveur (blacklist) puis nettoie le stockage local.
   * Le nettoyage local a lieu même si l'appel échoue : l'utilisateur ne doit
   * jamais rester « bloqué » connecté.
   */
  logout(): Observable<void> {
    if (environment.demoMode) {
      return of(undefined);
    }
    return this.http.post<void>('/api/auth/logout', {}).pipe(
      finalize(() => this.clear())
    );
  }

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.sessionSignal.set(null);
  }

  private persist(session: AuthSession): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.sessionSignal.set(session);
  }

  private readStoredSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const session = JSON.parse(raw) as AuthSession;
      if (!session?.accessToken || new Date(session.expiresAt).getTime() <= Date.now()) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return session;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }
}
