package com.military.management.dto.personnel;

import com.military.management.domain.Rank;
import com.military.management.domain.Specialty;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.Set;

/**
 * DTO de création. Les validations Jakarta protègent l'API avant même
 * d'atteindre le service : pas besoin de parsers à la main.
 *
 * <p>Les règles croisées (spécialité obligatoire pour un soldat, niveau de
 * commandement pour un officier) sont vérifiées dans le service car elles
 * dépendent du type choisi.</p>
 */
public record PersonnelCreateRequest(

        @NotBlank(message = "Le matricule est obligatoire")
        @Pattern(regexp = "^MIL-\\d{4}$", message = "Le matricule doit ressembler à MIL-1234")
        String matricule,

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

        @NotNull(message = "Le type de personnel est obligatoire")
        PersonnelType type,

        Specialty specialty,

        @Min(value = 1, message = "Le niveau de commandement minimum est 1")
        @Max(value = 5, message = "Le niveau de commandement maximum est 5")
        Integer commandLevel
) {
}
