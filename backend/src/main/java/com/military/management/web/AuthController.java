package com.military.management.web;

import com.military.management.dto.auth.AuthResponse;
import com.military.management.dto.auth.LoginRequest;
import com.military.management.dto.auth.UserResponse;
import com.military.management.service.AuthService;
import jakarta.validation.Valid;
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

/**
 * Endpoints d'authentification.
 *
 * <ul>
 *   <li>{@code POST /api/auth/login} : public, renvoie un JWT ;</li>
 *   <li>{@code POST /api/auth/logout} : authentifié, révoque le JWT courant ;</li>
 *   <li>{@code GET  /api/auth/me} : authentifié, renvoie le profil courant.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return service.login(request);
    }

    /**
     * Logout stateless : on révoque l'identifiant du jeton courant.
     * Le client doit aussi supprimer son jeton local.
     */
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@AuthenticationPrincipal Jwt jwt) {
        if (jwt != null) {
            service.logout(jwt.getId(), jwt.getExpiresAt());
        }
    }

    @GetMapping("/me")
    public UserResponse me(Authentication authentication) {
        return service.currentUser(authentication.getName());
    }
}
