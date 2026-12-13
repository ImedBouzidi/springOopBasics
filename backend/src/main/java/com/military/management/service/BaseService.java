package com.military.management.service;

import com.military.management.dto.base.BaseRequest;
import com.military.management.dto.base.BaseResponse;

import java.util.List;

/**
 * Contrat de service. Le contrôleur dépend de cette interface, pas de
 * l'implémentation : c'est l'inversion de dépendance (le "D" de SOLID).
 */
public interface BaseService {

    List<BaseResponse> findAll();

    BaseResponse get(Long id);

    BaseResponse create(BaseRequest request);

    BaseResponse update(Long id, BaseRequest request);

    void delete(Long id);
}
