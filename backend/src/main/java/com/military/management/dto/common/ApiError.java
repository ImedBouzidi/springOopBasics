package com.military.management.dto.common;

import java.time.Instant;
import java.util.Map;

/**
 * Format d'erreur unique de l'API.
 * Tous les contrôleurs renvoient la même structure, ce qui simplifie le front.
 */
public record ApiError(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors
) {
}
