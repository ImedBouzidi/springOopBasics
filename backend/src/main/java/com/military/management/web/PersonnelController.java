package com.military.management.web;

import com.military.management.dto.common.PageResponse;
import com.military.management.dto.personnel.*;
import com.military.management.service.PersonnelService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

/**
 * Contrôleur REST = fine couche HTTP.
 *
 * <p>Il ne contient aucune règle métier : il valide l'entrée, appelle le
 * service et choisit le code HTTP. Les règles vivent dans le domaine et les
 * services, ce qui les rend testables sans Spring MVC.</p>
 */
@Validated
@RestController
@RequestMapping("/api/personnel")
public class PersonnelController {

    private final PersonnelService service;

    public PersonnelController(PersonnelService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<PersonnelSummaryResponse> list(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(50) int size,
            @RequestParam(defaultValue = "lastName,asc") String sort,
            @RequestParam(required = false) Long unitId,
            @RequestParam(required = false) String search) {
        return service.list(page, size, sort, unitId, search);
    }

    @GetMapping("/{id}")
    public PersonnelResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<PersonnelResponse> create(@Valid @RequestBody PersonnelCreateRequest request) {
        PersonnelResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/personnel/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public PersonnelResponse update(@PathVariable Long id,
                                    @Valid @RequestBody PersonnelUpdateRequest request) {
        return service.update(id, request);
    }

    @PostMapping("/{id}/promote")
    public PromotionResponse promote(
            @PathVariable Long id,
            @RequestParam(defaultValue = "standardPromotionPolicy") String policy) {
        return service.promote(id, policy);
    }

    @PatchMapping("/{id}/active")
    public PersonnelResponse setActive(@PathVariable Long id, @RequestParam boolean active) {
        return service.setActive(id, active);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
