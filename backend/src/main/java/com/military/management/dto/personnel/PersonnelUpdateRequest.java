package com.military.management.dto.personnel;

import com.military.management.domain.Rank;
import com.military.management.domain.Specialty;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.Set;

/**
 * DTO de mise à jour. Le matricule et le type (soldat/officier) ne changent pas.
 * Les champs spécifiques sont optionnels : null signifie "ne pas modifier".
 */
public record PersonnelUpdateRequest(

        @NotBlank(message = "Le prénom est obligatoire")
        @Size(max = 60)
        String firstName,

        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 60)
        String lastName,

        @NotNull(message = "Le grade est obligatoire")
        Rank rank,

        @NotNull(message = "Le salaire de base est obligatoire")
        @DecimalMin(value = "0.00", message = "Le salaire ne peut pas être négatif")
        @Digits(integer = 10, fraction = 2)
        BigDecimal baseSalary,

        @NotNull(message = "L'unité est obligatoire")
        Long unitId,

        @Size(max = 10, message = "10 compétences maximum")
        Set<@NotBlank @Size(max = 50) String> skills,

        Specialty specialty,

        @Min(value = 1, message = "Le niveau de commandement minimum est 1")
        @Max(value = 5, message = "Le niveau de commandement maximum est 5")
        Integer commandLevel
) {
}
