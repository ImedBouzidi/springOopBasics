package com.military.management.dto.auth;

import com.military.management.security.UserAccount;

/**
 * Utilisateur exposé au front. Le hash du mot de passe ne sort jamais.
 */
public record UserResponse(
        Long id,
        String username,
        String displayName,
        String role,
        String roleLabel
) {
    public static UserResponse from(UserAccount account) {
        return new UserResponse(
                account.getId(),
                account.getUsername(),
                account.getDisplayName(),
                account.getRole().name(),
                account.getRole().label()
        );
    }
}
