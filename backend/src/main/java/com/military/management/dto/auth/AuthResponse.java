package com.military.management.dto.auth;

import java.time.Instant;

/**
 * Réponse d'une connexion réussie.
 *
 * <p>{@code expiresIn} est en secondes, pratique pour le front ; {@code expiresAt}
 * permet d'afficher une date ou de rafraîchir la session.</p>
 */
public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        Instant expiresAt,
        UserResponse user
) {
}
