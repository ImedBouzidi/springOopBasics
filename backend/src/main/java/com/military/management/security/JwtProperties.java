package com.military.management.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * Configuration du JWT, externalisée dans {@code application.yml}.
 *
 * <p>Le secret n'est jamais écrit en dur dans le code Java : il vient de la
 * configuration (et donc, en production, d'une variable d'environnement).</p>
 *
 * @param issuer         émetteur du jeton ({@code iss})
 * @param secret         clé HMAC encodée en Base64 (256 bits minimum)
 * @param accessTokenTtl durée de vie du jeton
 */
@ConfigurationProperties(prefix = "app.security.jwt")
public record JwtProperties(
        String issuer,
        String secret,
        Duration accessTokenTtl
) {
    public JwtProperties {
        if (accessTokenTtl == null) {
            accessTokenTtl = Duration.ofHours(8);
        }
        if (issuer == null || issuer.isBlank()) {
            issuer = "military-management";
        }
    }
}
