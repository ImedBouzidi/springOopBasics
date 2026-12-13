package com.military.management.mapper;

import com.military.management.domain.Base;
import com.military.management.domain.Unit;
import com.military.management.dto.base.BaseResponse;
import com.military.management.dto.unit.UnitResponse;
import com.military.management.repository.UnitRepository;
import org.springframework.stereotype.Component;

@Component
public class UnitMapper {

    public BaseResponse toResponse(Base base, long unitCount) {
        return new BaseResponse(
                base.getId(),
                base.getCode(),
                base.getName(),
                base.getLocation(),
                unitCount
        );
    }

    /** Mapping d'une projection : aucune entité chargée, aucun lazy loading. */
    public UnitResponse toResponse(UnitRepository.UnitSummaryProjection projection) {
        return new UnitResponse(
                projection.getId(),
                projection.getCode(),
                projection.getName(),
                projection.getType(),
                projection.getType().label(),
                projection.getBaseId(),
                projection.getBaseCode(),
                projection.getBaseName(),
                projection.getPersonnelCount(),
                projection.getMissionCount()
        );
    }

    /** Mapping d'une entité : les compteurs sont fournis par le service. */
    public UnitResponse toResponse(Unit unit, long personnelCount, long missionCount) {
        return new UnitResponse(
                unit.getId(),
                unit.getCode(),
                unit.getName(),
                unit.getType(),
                unit.getType().label(),
                unit.getBase().getId(),
                unit.getBase().getCode(),
                unit.getBase().getName(),
                personnelCount,
                missionCount
        );
    }
}
