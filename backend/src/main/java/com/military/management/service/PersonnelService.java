package com.military.management.service;

import com.military.management.dto.common.PageResponse;
import com.military.management.dto.personnel.*;

public interface PersonnelService {

    PageResponse<PersonnelSummaryResponse> list(int page,
                                                int size,
                                                String sort,
                                                Long unitId,
                                                String search);

    PersonnelResponse get(Long id);

    PersonnelResponse create(PersonnelCreateRequest request);

    PersonnelResponse update(Long id, PersonnelUpdateRequest request);

    PromotionResponse promote(Long id, String policyName);

    PersonnelResponse setActive(Long id, boolean active);

    void delete(Long id);
}
