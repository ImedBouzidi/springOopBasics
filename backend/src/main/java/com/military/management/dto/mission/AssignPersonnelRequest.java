package com.military.management.dto.mission;

import jakarta.validation.constraints.NotEmpty;

import java.util.Set;

/** Affectation en masse de personnel à une mission. */
public record AssignPersonnelRequest(
        @NotEmpty(message = "Au moins un identifiant de personnel est requis")
        Set<Long> personnelIds
) {
}
