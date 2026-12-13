package com.military.management.dto.personnel;

import com.military.management.domain.Rank;

import java.math.BigDecimal;

/** Version légère pour les listes : pas de collection LAZY, pas de N+1. */
public record PersonnelSummaryResponse(
        Long id,
        String matricule,
        String fullName,
        Rank rank,
        String rankLabel,
        String category,
        String unitCode,
        String unitName,
        boolean active,
        BigDecimal monthlyAllowance
) {
}
