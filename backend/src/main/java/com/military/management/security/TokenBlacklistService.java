package com.military.management.security;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Liste de révocation des jetons (déconnexion).
 *
 * <p>Un JWT est <strong>autonome</strong> : une fois signé, le serveur ne peut
 * pas « l'oublier » comme une session en mémoire. Pour que le logout soit
 * immédiat, on conserve donc l'identifiant unique du jeton ({@code jti})
 * jusqu'à sa date d'expiration. Le validateur JWT refuse ensuite ce jeton.</p>
 *
 * <p>En production, cette liste serait partagée entre instances (Redis,
 * base de données) car un {@code ConcurrentHashMap} est local au processus.</p>
 */
@Service
public class TokenBlacklistService {

    /** jti → date d'expiration du jeton révoqué. */
    private final Map<String, Instant> revoked = new ConcurrentHashMap<>();

    public void revoke(String tokenId, Instant expiresAt) {
        if (tokenId == null || expiresAt == null) {
            return;
        }
        revoked.put(tokenId, expiresAt);
        purgeExpired();
    }

    public boolean isRevoked(String tokenId) {
        if (tokenId == null) {
            return false;
        }
        Instant expiresAt = revoked.get(tokenId);
        if (expiresAt == null) {
            return false;
        }
        if (expiresAt.isBefore(Instant.now())) {
            revoked.remove(tokenId);
            return false;
        }
        return true;
    }

    /** Nettoyage opportuniste : un jeton expiré n'a plus besoin d'être conservé. */
    private void purgeExpired() {
        Instant now = Instant.now();
        revoked.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
    }

    /** Utilisé par les tests pour repartir d'un état propre. */
    public void clear() {
        revoked.clear();
    }
}
