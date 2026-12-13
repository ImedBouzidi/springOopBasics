/** Contrats d'authentification, alignés sur les DTO du backend. */

export type UserRole = 'ADMIN' | 'OFFICIER';

export interface AuthUser {
  id: number;
  username: string;
  displayName: string;
  role: UserRole;
  roleLabel: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthSession {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  expiresAt: string;
  user: AuthUser;
}
