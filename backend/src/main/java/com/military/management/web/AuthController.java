package com.military.management.web;

import com.military.management.dto.auth.AuthResponse;
import com.military.management.dto.auth.LoginRequest;
import com.military.management.dto.auth.UserResponse;
import com.military.management.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

/**
 * Endpoints d'authentification.
 *
 * <ul>
 *   <li>{@code POST /api/auth/login} : public, renvoie un JWT ;</li>
 *   <li>{@code POST /api/auth/logout} : authentifié, révoque le JWT courant ;</li>
 *   <li>{@code GET  /api/auth/me} : authentifié, renvoie le profil courant.</li>
 * </ul>
 *
 * <p>En mode démo ({@code app.security.demo-mode=true}), l'authentification est
 * neutralisée : {@code /api/auth/me} renvoie un profil de démonstration et
 * {@code /api/auth/login} délivre une session factice, sans vérifier de mot de
 * passe.</p>
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final UserResponse DEMO_USER = new UserResponse(
            0L, "demo", "Capitaine Démo", "ADMIN", "Administrateur"
    );
    private static final long DEMO_TTL_SECONDS = 28_800L;

    private final AuthService service;
    private final boolean demoMode;

    public AuthController(AuthService service,
                          @Value("${app.security.demo-mode:false}") boolean demoMode) {
        this.service = service;
        this.demoMode = demoMode;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        if (demoMode) {
            return new AuthResponse(
                    "demo-mode",
                    "Bearer",
                    DEMO_TTL_SECONDS,
                    Instant.now().plusSeconds(DEMO_TTL_SECONDS),
                    DEMO_USER
            );
        }
        return service.login(request);
    }

    /**
     * Logout stateless : on révoque l'identifiant du jeton courant.
     * Le client doit aussi supprimer son jeton local.
     */
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@AuthenticationPrincipal Jwt jwt) {
        if (!demoMode && jwt != null) {
            service.logout(jwt.getId(), jwt.getExpiresAt());
        }
    }

    @GetMapping("/me")
    public UserResponse me(Authentication authentication) {
        if (demoMode) {
            return DEMO_USER;
        }
        return service.currentUser(authentication.getName());
    }
}
