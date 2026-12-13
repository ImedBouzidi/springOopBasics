package com.military.management.service.impl;

import com.military.management.domain.*;
import com.military.management.dto.common.PageResponse;
import com.military.management.dto.personnel.*;
import com.military.management.exception.BusinessRuleException;
import com.military.management.exception.DuplicateMatriculeException;
import com.military.management.exception.InvalidRequestException;
import com.military.management.exception.ResourceNotFoundException;
import com.military.management.mapper.PersonnelMapper;
import com.military.management.oop.PromotionPolicy;
import com.military.management.repository.PersonnelRepository;
import com.military.management.repository.UnitRepository;
import com.military.management.service.PersonnelService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.Set;

@Service
@Transactional(readOnly = true)
public class PersonnelServiceImpl implements PersonnelService {

    private static final Set<String> SORTABLE_FIELDS = Set.of(
            "id", "matricule", "firstName", "lastName", "rank", "baseSalary", "active");
    private static final int MAX_PAGE_SIZE = 50;

    private final PersonnelRepository personnel;
    private final UnitRepository units;
    private final PersonnelMapper mapper;

    /**
     * Spring injecte ici TOUS les beans qui implémentent PromotionPolicy,
     * indexés par leur nom de bean. C'est de l'IoC + du polymorphisme :
     * on ajoute une politique sans modifier ce service.
     */
    private final Map<String, PromotionPolicy> promotionPolicies;

    public PersonnelServiceImpl(PersonnelRepository personnel,
                                UnitRepository units,
                                PersonnelMapper mapper,
                                Map<String, PromotionPolicy> promotionPolicies) {
        this.personnel = personnel;
        this.units = units;
        this.mapper = mapper;
        this.promotionPolicies = promotionPolicies;
    }

    @Override
    public PageResponse<PersonnelSummaryResponse> list(int page,
                                                       int size,
                                                       String sort,
                                                       Long unitId,
                                                       String search) {
        if (page < 0) {
            throw new InvalidRequestException("Le numéro de page doit être positif ou nul");
        }
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(page, safeSize, parseSort(sort));

        Page<Personnel> result;
        String term = search == null ? "" : search.trim();
        if (!term.isEmpty() && unitId != null) {
            result = personnel.searchByUnit(unitId, term, pageable);
        } else if (!term.isEmpty()) {
            result = personnel.search(term, pageable);
        } else if (unitId != null) {
            result = personnel.findByUnitId(unitId, pageable);
        } else {
            result = personnel.findAll(pageable);
        }

        return PageResponse.from(result.map(mapper::toSummary));
    }

    @Override
    public PersonnelResponse get(Long id) {
        return mapper.toDetail(findEntity(id));
    }

    @Override
    @Transactional
    public PersonnelResponse create(PersonnelCreateRequest request) {
        if (personnel.existsByMatricule(request.matricule())) {
            throw new DuplicateMatriculeException(request.matricule());
        }
        Unit unit = findUnit(request.unitId());

        Personnel created = switch (request.type()) {
            case SOLDAT -> createSoldier(request, unit);
            case OFFICIER -> createOfficer(request, unit);
        };

        created.replaceSkills(request.skills());
        Personnel saved = personnel.save(created);
        return mapper.toDetail(saved);
    }

    private Soldier createSoldier(PersonnelCreateRequest request, Unit unit) {
        if (request.specialty() == null) {
            throw new InvalidRequestException("La spécialité est obligatoire pour un soldat");
        }
        return new Soldier(
                request.matricule(),
                request.firstName(),
                request.lastName(),
                request.rank(),
                request.baseSalary(),
                unit,
                request.specialty()
        );
    }

    private Officer createOfficer(PersonnelCreateRequest request, Unit unit) {
        if (request.commandLevel() == null) {
            throw new InvalidRequestException("Le niveau de commandement est obligatoire pour un officier");
        }
        return new Officer(
                request.matricule(),
                request.firstName(),
                request.lastName(),
                request.rank(),
                request.baseSalary(),
                unit,
                request.commandLevel()
        );
    }

    @Override
    @Transactional
    public PersonnelResponse update(Long id, PersonnelUpdateRequest request) {
        Personnel person = findEntity(id);
        Unit unit = findUnit(request.unitId());

        person.updateIdentity(request.firstName(), request.lastName(), request.baseSalary());
        person.changeRank(request.rank());
        person.moveTo(unit);
        if (request.skills() != null) {
            person.replaceSkills(request.skills());
        }

        if (person instanceof Soldier soldier) {
            if (request.specialty() != null) {
                soldier.changeSpecialty(request.specialty());
            }
            if (request.commandLevel() != null) {
                throw new InvalidRequestException("Un soldat ne peut pas avoir un niveau de commandement");
            }
        } else if (person instanceof Officer officer) {
            if (request.commandLevel() != null) {
                officer.changeCommandLevel(request.commandLevel());
            }
            if (request.specialty() != null) {
                throw new InvalidRequestException("Un officier ne peut pas avoir une spécialité de soldat");
            }
        }

        return mapper.toDetail(person);
    }

    @Override
    @Transactional
    public PromotionResponse promote(Long id, String policyName) {
        Personnel person = findEntity(id);
        Rank previous = person.getRank();

        String requestedPolicy = (policyName == null || policyName.isBlank())
                ? "standardPromotionPolicy"
                : policyName;
        PromotionPolicy policy = promotionPolicies.get(requestedPolicy);
        if (policy == null) {
            throw new InvalidRequestException("Politique de promotion inconnue : " + requestedPolicy);
        }

        Rank target = policy.nextRank(previous);
        person.promoteTo(target);

        return new PromotionResponse(
                mapper.toDetail(person),
                policy.name(),
                previous,
                person.getRank()
        );
    }

    @Override
    @Transactional
    public PersonnelResponse setActive(Long id, boolean active) {
        Personnel person = findEntity(id);
        if (active) {
            person.reactivate();
        } else {
            person.deactivate();
        }
        return mapper.toDetail(person);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Personnel person = findEntity(id);
        if (!person.getMissions().isEmpty()) {
            throw new BusinessRuleException(
                    "Impossible de supprimer un militaire affecté à une mission");
        }
        personnel.delete(person);
    }

    private Personnel findEntity(Long id) {
        return personnel.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Personnel", id));
    }

    private Unit findUnit(Long unitId) {
        return units.findDetailedById(unitId)
                .orElseThrow(() -> new ResourceNotFoundException("Unité", unitId));
    }

    private Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Direction.ASC, "lastName");
        }
        String[] parts = sort.split(",");
        String field = parts[0].trim();
        if (!SORTABLE_FIELDS.contains(field)) {
            throw new InvalidRequestException(
                    "Tri non autorisé : '" + field + "'. Champs possibles : " + SORTABLE_FIELDS);
        }
        Sort.Direction direction = parts.length > 1 && parts[1].equalsIgnoreCase("desc")
                ? Sort.Direction.DESC
                : Sort.Direction.ASC;
        return Sort.by(direction, field);
    }
}
