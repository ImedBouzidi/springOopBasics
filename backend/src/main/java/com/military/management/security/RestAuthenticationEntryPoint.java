package com.military.management.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

/**
 * Appelé quand une requête arrive sans jeton valide (ou avec un jeton expiré /
 * révoqué). Réponse : HTTP 401 au format JSON de l'API.
 */
@Component
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ApiErrorWriter writer;

    public RestAuthenticationEntryPoint(ApiErrorWriter writer) {
        this.writer = writer;
    }

    @Override
    public void commence(HttpServletRequest request,
                         HttpServletResponse response,
                         AuthenticationException authException) {
        writer.write(response, HttpStatus.UNAUTHORIZED,
                "Authentification requise : fournissez un jeton Bearer valide",
                request.getRequestURI());
    }
}
