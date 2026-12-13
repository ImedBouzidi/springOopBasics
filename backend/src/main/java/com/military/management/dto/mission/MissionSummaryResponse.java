package com.military.management.dto.mission;

import com.military.management.domain.MissionPriority;
import com.military.management.domain.MissionStatus;

import java.time.LocalDate;

/** Version liste, issue d'une projection SQL (aucune entité chargée). */
public record MissionSummaryResponse(
        Long id,
        String code,
        String title,
        MissionStatus status,
        String statusLabel,
        MissionPriority priority,
        String priorityLabel,
        LocalDate startDate,
        LocalDate endDate,
        Long unitId,
        String unitCode,
        String unitName,
        long assignedCount
) {
}
