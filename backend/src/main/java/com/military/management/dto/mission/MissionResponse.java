package com.military.management.dto.mission;

import com.military.management.domain.MissionPriority;
import com.military.management.domain.MissionStatus;
import com.military.management.dto.personnel.PersonnelSummaryResponse;

import java.time.LocalDate;
import java.util.List;

public record MissionResponse(
        Long id,
        String code,
        String title,
        String description,
        MissionStatus status,
        String statusLabel,
        MissionPriority priority,
        String priorityLabel,
        LocalDate startDate,
        LocalDate endDate,
        String cancellationReason,
        Long unitId,
        String unitCode,
        String unitName,
        List<PersonnelSummaryResponse> assignedPersonnel,
        long version
) {
}
