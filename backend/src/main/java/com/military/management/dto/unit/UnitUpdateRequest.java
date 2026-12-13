package com.military.management.dto.unit;

import com.military.management.domain.UnitType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Mise à jour : le code d'unité est stable, on ne le change pas. */
public record UnitUpdateRequest(
        @NotBlank(message = "Le nom de l'unité est obligatoire")
        @Size(max = 100)
        String name,

        @NotNull(message = "Le type d'unité est obligatoire")
        UnitType type,

        @NotNull(message = "La base est obligatoire")
        Long baseId
) {
}
