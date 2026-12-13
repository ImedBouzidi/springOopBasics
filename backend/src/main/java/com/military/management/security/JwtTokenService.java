package com.military.management.security;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Fabrique les jetons JWT signés en HMAC-SHA256.
 *
 * <p>Structure d'un JWT : {@code header.payload.signature}. Le payload contient
 * le sujet ({@code sub}), l'émetteur ({@code iss}), les dates, un identifiant
 * unique ({@code jti}) et les rôles. Il est lisible par tous : un JWT
 * <strong>n'est pas chiffré</strong>, seulement signé. On n'y met donc jamais
 * de données sensibles.</p>
 */
@Service
public class JwtTokenService {

    private final JwtEncoder encoder;
    private final JwtProperties properties;

    public JwtTokenService(JwtEncoder encoder, JwtProperties properties) {
        this.encoder = encoder;
        this.properties = properties;
    }

    public IssuedToken issue(UserAccount account) {
        Instant issuedAt = Instant.now();
        Instant expiresAt = issuedAt.plus(properties.accessTokenTtl());
        String tokenId = UUID.randomUUID().toString();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(properties.issuer())
                .subject(account.getUsername())
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .id(tokenId)
                .claim("name", account.getDisplayName())
                .claim("roles", List.of("ROLE_" + account.getRole().name()))
                .build();

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String value = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new IssuedToken(value, tokenId, expiresAt);
    }

    /** Résultat interne de la génération. */
    public record IssuedToken(String value, String id, Instant expiresAt) {
    }
}
