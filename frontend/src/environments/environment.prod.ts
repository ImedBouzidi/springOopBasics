/**
 * Environnement de production (déploiement Render) : version démo.
 * Aucune authentification : l'application ouvre directement le tableau de bord
 * avec une session de démonstration et appelle l'API sans jeton.
 */
export const environment = {
  production: true,
  demoMode: true
};
