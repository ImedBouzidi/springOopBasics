package com.military.management.service.impl;

import com.military.management.domain.Base;
import com.military.management.domain.Unit;
import com.military.management.dto.unit.UnitRequest;
import com.military.management.dto.unit.UnitResponse;
import com.military.management.dto.unit.UnitUpdateRequest;
import com.military.management.exception.BusinessRuleException;
import com.military.management.exception.DuplicateResourceException;
import com.military.management.exception.ResourceNotFoundException;
import com.military.management.mapper.UnitMapper;
import com.military.management.repository.BaseRepository;
import com.military.management.repository.MissionRepository;
import com.military.management.repository.PersonnelRepository;
import com.military.management.repository.UnitRepository;
import com.military.management.service.UnitService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class UnitServiceImpl implements UnitService {

    private final UnitRepository units;
    private final BaseRepository bases;
    private final PersonnelRepository personnel;
    private final MissionRepository missions;
    private final UnitMapper mapper;

    public UnitServiceImpl(UnitRepository units,
                           BaseRepository bases,
                           PersonnelRepository personnel,
                           MissionRepository missions,
                           UnitMapper mapper) {
        this.units = units;
        this.bases = bases;
        this.personnel = personnel;
        this.missions = missions;
        this.mapper = mapper;
    }

    @Override
    public List<UnitResponse> findAll() {
        // Projection SQL : pas d'entité, pas de collection LAZY, pas de N+1.
        return units.findAllSummaries().stream()
                .map(mapper::toResponse)
                .toList();
    }

    @Override
    public UnitResponse get(Long id) {
        Unit unit = findEntity(id);
        return mapper.toResponse(unit, personnel.countByUnitId(id), missions.countByUnitId(id));
    }

    @Override
    @Transactional
    public UnitResponse create(UnitRequest request) {
        if (units.existsByCode(request.code())) {
            throw new DuplicateResourceException("code", request.code());
        }
        Base base = findBase(request.baseId());
        Unit saved = units.save(new Unit(request.code(), request.name(), request.type(), base));
        return mapper.toResponse(saved, 0, 0);
    }

    @Override
    @Transactional
    public UnitResponse update(Long id, UnitUpdateRequest request) {
        Unit unit = findEntity(id);
        Base base = findBase(request.baseId());
        unit.rename(request.name());
        unit.changeType(request.type());
        unit.moveTo(base);
        return mapper.toResponse(unit, personnel.countByUnitId(id), missions.countByUnitId(id));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Unit unit = findEntity(id);
        if (personnel.countByUnitId(id) > 0 || missions.countByUnitId(id) > 0) {
            throw new BusinessRuleException(
                    "Impossible de supprimer une unité qui contient du personnel ou des missions");
        }
        units.delete(unit);
    }

    private Unit findEntity(Long id) {
        return units.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Unité", id));
    }

    private Base findBase(Long id) {
        return bases.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Base", id));
    }
}
