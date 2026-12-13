package com.military.management.dto.auth;

import jakarta.validation.constraints.NotBlank;

/**
 * Corps de la requête de connexion.
 *
 * <p>Un DTO et pas l'entité : le client n'envoie que deux champs, et on ne veut
 * surtout pas qu'il puisse préciser un rôle ou un identifiant.</p>
 */
public record LoginRequest(
        @NotBlank(message = "Le nom d'utilisateur est obligatoire")
        String username,

        @NotBlank(message = "Le mot de passe est obligatoire")
        String password
) {
}
