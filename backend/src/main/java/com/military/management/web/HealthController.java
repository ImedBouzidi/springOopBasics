package com.military.management.web;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Sonde de santé publique (sans authentification).
 *
 * <p>Utilisée par Render comme {@code healthCheckPath} : elle doit répondre
 * 200 même quand l'authentification est active, contrairement à
 * {@code /api/auth/me} qui exige un jeton et renvoie 401.</p>
 */
@RestController
@RequestMapping("/api/health")
public class HealthController {

    @GetMapping
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }
}
