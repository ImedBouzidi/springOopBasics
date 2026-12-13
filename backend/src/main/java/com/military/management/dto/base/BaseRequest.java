package com.military.management.dto.base;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** DTO d'entrée : ne jamais exposer l'entité JPA au client. */
public record BaseRequest(
        @NotBlank(message = "Le code de la base est obligatoire")
        @Size(max = 20)
        String code,

        @NotBlank(message = "Le nom de la base est obligatoire")
        @Size(max = 100)
        String name,

        @NotBlank(message = "La localisation est obligatoire")
        @Size(max = 120)
        String location
) {
}
