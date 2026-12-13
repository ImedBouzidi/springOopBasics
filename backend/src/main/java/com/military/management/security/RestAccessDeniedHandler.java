package com.military.management.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

/**
 * Appelé quand l'utilisateur est authentifié mais n'a pas le rôle requis.
 * Réponse : HTTP 403 au format JSON de l'API.
 */
@Component
public class RestAccessDeniedHandler implements AccessDeniedHandler {

    private final ApiErrorWriter writer;

    public RestAccessDeniedHandler(ApiErrorWriter writer) {
        this.writer = writer;
    }

    @Override
    public void handle(HttpServletRequest request,
                       HttpServletResponse response,
                       AccessDeniedException accessDeniedException) {
        writer.write(response, HttpStatus.FORBIDDEN,
                "Accès refusé : votre rôle ne permet pas cette action",
                request.getRequestURI());
    }
}
