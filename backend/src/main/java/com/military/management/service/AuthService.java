package com.military.management.service;

import com.military.management.dto.auth.AuthResponse;
import com.military.management.dto.auth.LoginRequest;
import com.military.management.dto.auth.UserResponse;

import java.time.Instant;

/**
 * Contrat d'authentification.
 *
 * <p>Le contrôleur dépend de cette interface, pas de l'implémentation : on
 * pourrait brancher un fournisseur OAuth2/LDAP sans toucher au reste du code.</p>
 */
public interface AuthService {

    AuthResponse login(LoginRequest request);

    void logout(String tokenId, Instant expiresAt);

    UserResponse currentUser(String username);
}
