import { AuthSession } from './models/auth.model';

/**
 * Session fictive utilisée en mode démo (build de production) : aucun jeton,
 * aucun appel à /api/auth/login. Le backend en profil "demo" accepte les
 * requêtes /api/** sans authentification.
 */
export function createDemoSession(): AuthSession {
  const expiresAt = new Date();
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);

  return {
    accessToken: '',
    tokenType: 'Demo',
    expiresIn: 0,
    expiresAt: expiresAt.toISOString(),
    user: {
      id: 0,
      username: 'demo',
      displayName: 'Capitaine Démo',
      role: 'ADMIN',
      roleLabel: 'Administrateur · Démo'
    }
  };
}
