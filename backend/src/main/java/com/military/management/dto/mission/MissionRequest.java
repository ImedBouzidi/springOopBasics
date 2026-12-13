package com.military.management.dto.mission;

import com.military.management.domain.MissionPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record MissionRequest(
        @NotBlank(message = "Le code de mission est obligatoire")
        @Size(max = 30)
        String code,

        @NotBlank(message = "Le titre est obligatoire")
        @Size(max = 150)
        String title,

        @Size(max = 1000)
        String description,

        @NotNull(message = "La priorité est obligatoire")
        MissionPriority priority,

        LocalDate startDate,

        LocalDate endDate,

        @NotNull(message = "L'unité est obligatoire")
        Long unitId
) {
}
