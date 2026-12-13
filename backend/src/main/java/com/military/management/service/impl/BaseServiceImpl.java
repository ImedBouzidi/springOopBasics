package com.military.management.service.impl;

import com.military.management.domain.Base;
import com.military.management.dto.base.BaseRequest;
import com.military.management.dto.base.BaseResponse;
import com.military.management.exception.BusinessRuleException;
import com.military.management.exception.DuplicateResourceException;
import com.military.management.exception.ResourceNotFoundException;
import com.military.management.mapper.UnitMapper;
import com.military.management.repository.BaseRepository;
import com.military.management.repository.UnitRepository;
import com.military.management.service.BaseService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class BaseServiceImpl implements BaseService {

    private final BaseRepository bases;
    private final UnitRepository units;
    private final UnitMapper mapper;

    public BaseServiceImpl(BaseRepository bases, UnitRepository units, UnitMapper mapper) {
        this.bases = bases;
        this.units = units;
        this.mapper = mapper;
    }

    @Override
    public List<BaseResponse> findAll() {
        return bases.findAll(Sort.by(Sort.Direction.ASC, "code")).stream()
                .map(base -> mapper.toResponse(base, units.countByBaseId(base.getId())))
                .toList();
    }

    @Override
    public BaseResponse get(Long id) {
        Base base = findEntity(id);
        return mapper.toResponse(base, units.countByBaseId(base.getId()));
    }

    @Override
    @Transactional
    public BaseResponse create(BaseRequest request) {
        if (bases.existsByCode(request.code())) {
            throw new DuplicateResourceException("code", request.code());
        }
        if (bases.existsByName(request.name())) {
            throw new DuplicateResourceException("name", request.name());
        }
        Base saved = bases.save(new Base(request.code(), request.name(), request.location()));
        return mapper.toResponse(saved, 0);
    }

    @Override
    @Transactional
    public BaseResponse update(Long id, BaseRequest request) {
        Base base = findEntity(id);
        if (bases.existsByCode(request.code()) && !base.getCode().equals(request.code())) {
            throw new DuplicateResourceException("code", request.code());
        }
        if (bases.existsByName(request.name()) && !base.getName().equalsIgnoreCase(request.name())) {
            throw new DuplicateResourceException("name", request.name());
        }
        base.changeCode(request.code());
        base.rename(request.name());
        base.relocate(request.location());
        return mapper.toResponse(base, units.countByBaseId(id));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Base base = findEntity(id);
        if (units.countByBaseId(id) > 0) {
            throw new BusinessRuleException("Impossible de supprimer une base contenant des unités");
        }
        bases.delete(base);
    }

    private Base findEntity(Long id) {
        return bases.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Base", id));
    }
}
