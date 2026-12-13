package com.military.management.service;

import com.military.management.dto.mission.*;

import java.util.List;

public interface MissionService {

    List<MissionSummaryResponse> list(Long unitId);

    MissionResponse get(Long id);

    MissionResponse create(MissionRequest request);

    MissionResponse update(Long id, MissionUpdateRequest request);

    MissionResponse assign(Long id, AssignPersonnelRequest request);

    MissionResponse unassign(Long id, Long personnelId);

    MissionResponse start(Long id);

    MissionResponse complete(Long id);

    MissionResponse cancel(Long id, String reason);

    void delete(Long id);
}
