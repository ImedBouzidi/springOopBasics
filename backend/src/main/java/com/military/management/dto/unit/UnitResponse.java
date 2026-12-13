package com.military.management.dto.unit;

import com.military.management.domain.UnitType;

public record UnitResponse(
        Long id,
        String code,
        String name,
        UnitType type,
        String typeLabel,
        Long baseId,
        String baseCode,
        String baseName,
        long personnelCount,
        long missionCount
) {
}
