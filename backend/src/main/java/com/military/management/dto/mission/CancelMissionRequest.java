package com.military.management.dto.mission;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelMissionRequest(
        @NotBlank(message = "Le motif d'annulation est obligatoire")
        @Size(max = 500)
        String reason
) {
}
