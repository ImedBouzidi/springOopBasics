package com.military.management.service;

import com.military.management.dto.unit.UnitRequest;
import com.military.management.dto.unit.UnitResponse;
import com.military.management.dto.unit.UnitUpdateRequest;

import java.util.List;

public interface UnitService {

    List<UnitResponse> findAll();

    UnitResponse get(Long id);

    UnitResponse create(UnitRequest request);

    UnitResponse update(Long id, UnitUpdateRequest request);

    void delete(Long id);
}
