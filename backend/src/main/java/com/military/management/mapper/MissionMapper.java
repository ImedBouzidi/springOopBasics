package com.military.management.mapper;

import com.military.management.domain.Mission;
import com.military.management.dto.mission.MissionResponse;
import com.military.management.dto.mission.MissionSummaryResponse;
import com.military.management.dto.personnel.PersonnelSummaryResponse;
import com.military.management.repository.MissionRepository;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;

@Component
public class MissionMapper {

    private final PersonnelMapper personnelMapper;

    public MissionMapper(PersonnelMapper personnelMapper) {
        this.personnelMapper = personnelMapper;
    }

    public MissionSummaryResponse toSummary(MissionRepository.MissionSummaryProjection projection) {
        return new MissionSummaryResponse(
                projection.getId(),
                projection.getCode(),
                projection.getTitle(),
                projection.getStatus(),
                projection.getStatus().label(),
                projection.getPriority(),
                projection.getPriority().label(),
                projection.getStartDate(),
                projection.getEndDate(),
                projection.getUnitId(),
                projection.getUnitCode(),
                projection.getUnitName(),
                projection.getAssignedCount()
        );
    }

    public MissionResponse toDetail(Mission mission) {
        List<PersonnelSummaryResponse> assigned = mission.getAssignedPersonnel().stream()
                .map(personnelMapper::toSummary)
                .sorted(Comparator.comparing(PersonnelSummaryResponse::matricule))
                .toList();

        return new MissionResponse(
                mission.getId(),
                mission.getCode(),
                mission.getTitle(),
                mission.getDescription(),
                mission.getStatus(),
                mission.getStatus().label(),
                mission.getPriority(),
                mission.getPriority().label(),
                mission.getStartDate(),
                mission.getEndDate(),
                mission.getCancellationReason(),
                mission.getUnit().getId(),
                mission.getUnit().getCode(),
                mission.getUnit().getName(),
                assigned,
                mission.getVersion()
        );
    }
}
