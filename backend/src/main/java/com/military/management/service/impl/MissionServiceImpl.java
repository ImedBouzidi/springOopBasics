package com.military.management.service.impl;

import com.military.management.domain.Mission;
import com.military.management.domain.Personnel;
import com.military.management.domain.Unit;
import com.military.management.dto.mission.*;
import com.military.management.dto.personnel.PersonnelSummaryResponse;
import com.military.management.exception.BusinessRuleException;
import com.military.management.exception.DuplicateResourceException;
import com.military.management.exception.ResourceNotFoundException;
import com.military.management.mapper.MissionMapper;
import com.military.management.repository.MissionRepository;
import com.military.management.repository.PersonnelRepository;
import com.military.management.repository.UnitRepository;
import com.military.management.service.MissionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
@Transactional(readOnly = true)
public class MissionServiceImpl implements MissionService {

    private final MissionRepository missions;
    private final PersonnelRepository personnel;
    private final UnitRepository units;
    private final MissionMapper mapper;

    public MissionServiceImpl(MissionRepository missions,
                              PersonnelRepository personnel,
                              UnitRepository units,
                              MissionMapper mapper) {
        this.missions = missions;
        this.personnel = personnel;
        this.units = units;
        this.mapper = mapper;
    }

    @Override
    public List<MissionSummaryResponse> list(Long unitId) {
        return missions.findAllSummaries().stream()
                .filter(projection -> unitId == null || unitId.equals(projection.getUnitId()))
                .map(mapper::toSummary)
                .toList();
    }

    @Override
    public MissionResponse get(Long id) {
        return mapper.toDetail(findEntity(id));
    }

    @Override
    @Transactional
    public MissionResponse create(MissionRequest request) {
        if (missions.existsByCode(request.code())) {
            throw new DuplicateResourceException("code", request.code());
        }
        Unit unit = findUnit(request.unitId());
        Mission mission = new Mission(
                request.code(),
                request.title(),
                request.description(),
                request.priority(),
                request.startDate(),
                request.endDate(),
                unit
        );
        Mission saved = missions.save(mission);
        return mapper.toDetail(saved);
    }

    @Override
    @Transactional
    public MissionResponse update(Long id, MissionUpdateRequest request) {
        Mission mission = findEntity(id);
        Unit unit = findUnit(request.unitId());
        mission.updateDetails(
                request.title(),
                request.description(),
                request.priority(),
                request.startDate(),
                request.endDate(),
                unit
        );
        return mapper.toDetail(mission);
    }

    @Override
    @Transactional
    public MissionResponse assign(Long id, AssignPersonnelRequest request) {
        Mission mission = findEntity(id);
        Set<Long> ids = request.personnelIds();

        List<Personnel> found = personnel.findAllById(ids);
        if (found.size() != ids.size()) {
            throw new ResourceNotFoundException("Personnel", "un ou plusieurs identifiants de " + ids);
        }
        found.forEach(mission::assign);
        return mapper.toDetail(mission);
    }

    @Override
    @Transactional
    public MissionResponse unassign(Long id, Long personnelId) {
        Mission mission = findEntity(id);
        Personnel person = personnel.findById(personnelId)
                .orElseThrow(() -> new ResourceNotFoundException("Personnel", personnelId));
        mission.unassign(person);
        return mapper.toDetail(mission);
    }

    @Override
    @Transactional
    public MissionResponse start(Long id) {
        Mission mission = findEntity(id);
        mission.start();
        return mapper.toDetail(mission);
    }

    @Override
    @Transactional
    public MissionResponse complete(Long id) {
        Mission mission = findEntity(id);
        mission.complete();
        return mapper.toDetail(mission);
    }

    @Override
    @Transactional
    public MissionResponse cancel(Long id, String reason) {
        Mission mission = findEntity(id);
        if (reason == null || reason.isBlank()) {
            throw new BusinessRuleException("Un motif d'annulation est obligatoire");
        }
        mission.cancel(reason.trim());
        return mapper.toDetail(mission);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Mission mission = findEntity(id);
        missions.delete(mission);
    }

    private Mission findEntity(Long id) {
        return missions.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Mission", id));
    }

    private Unit findUnit(Long id) {
        return units.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Unité", id));
    }

    /** Utilisé par la démonstration de structures : noms des personnes affectées. */
    public List<String> assignmentLabels(Long missionId) {
        return findEntity(missionId).getAssignedPersonnel().stream()
                .map(Personnel::assignmentLabel)
                .toList();
    }
}
