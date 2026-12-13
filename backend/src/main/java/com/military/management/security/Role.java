package com.military.management.security;

/**
 * Rôles applicatifs.
 *
 * <p>On reste volontairement simple : deux rôles suffisent pour la démo.
 * Spring Security ajoutera automatiquement le préfixe {@code ROLE_} lors de la
 * construction de l'{@link org.springframework.security.core.userdetails.User}.</p>
 */
public enum Role {
    ADMIN("Administrateur"),
    OFFICIER("Officier");

    private final String label;

    Role(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
