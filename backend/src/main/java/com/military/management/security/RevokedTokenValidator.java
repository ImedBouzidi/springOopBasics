package com.military.management.security;

import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/**
 * Validateur personnalisé branché sur le {@code JwtDecoder}.
 *
 * <p>En plus de la signature, de l'expiration et de l'émetteur (validés par
 * Spring Security), on refuse ici tout jeton dont le {@code jti} a été révoqué
 * lors d'un logout.</p>
 */
@Component
public class RevokedTokenValidator implements OAuth2TokenValidator<Jwt> {

    private final TokenBlacklistService blacklist;

    public RevokedTokenValidator(TokenBlacklistService blacklist) {
        this.blacklist = blacklist;
    }

    @Override
    public OAuth2TokenValidatorResult validate(Jwt token) {
        if (blacklist.isRevoked(token.getId())) {
            OAuth2Error error = new OAuth2Error(
                    "invalid_token",
                    "Ce jeton a été révoqué par une déconnexion",
                    null
            );
            return OAuth2TokenValidatorResult.failure(error);
        }
        return OAuth2TokenValidatorResult.success();
    }
}
