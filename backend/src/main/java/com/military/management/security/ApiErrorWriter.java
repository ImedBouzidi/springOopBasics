package com.military.management.security;

import com.military.management.dto.common.ApiError;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;

/**
 * Écrit une erreur de sécurité au même format que le reste de l'API.
 *
 * <p>Les exceptions levées dans la chaîne de filtres Spring Security ne passent
 * pas par {@code @RestControllerAdvice}. Sans ce composant, un 401 renverrait
 * une page HTML par défaut au lieu du JSON {@code ApiError} attendu par le
 * front.</p>
 */
@Component
public class ApiErrorWriter {

    private final ObjectMapper mapper;

    public ApiErrorWriter(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public void write(HttpServletResponse response, HttpStatus status, String message, String path) {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        ApiError error = new ApiError(
                Instant.now(),
                status.value(),
                status.getReasonPhrase(),
                message,
                path,
                Map.of()
        );
        try {
            mapper.writeValue(response.getOutputStream(), error);
        } catch (Exception ex) {
            try {
                response.sendError(status.value(), message);
            } catch (Exception ignored) {
                // La réponse est déjà engagée : rien de plus à faire.
            }
        }
    }
}
