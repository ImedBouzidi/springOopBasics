package com.military.management.web;

import com.military.management.dto.mission.*;
import com.military.management.service.MissionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/missions")
public class MissionController {

    private final MissionService service;

    public MissionController(MissionService service) {
        this.service = service;
    }

    @GetMapping
    public List<MissionSummaryResponse> list(@RequestParam(required = false) Long unitId) {
        return service.list(unitId);
    }

    @GetMapping("/{id}")
    public MissionResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<MissionResponse> create(@Valid @RequestBody MissionRequest request) {
        MissionResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/missions/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public MissionResponse update(@PathVariable Long id,
                                  @Valid @RequestBody MissionUpdateRequest request) {
        return service.update(id, request);
    }

    @PostMapping("/{id}/assign")
    public MissionResponse assign(@PathVariable Long id,
                                  @Valid @RequestBody AssignPersonnelRequest request) {
        return service.assign(id, request);
    }

    @DeleteMapping("/{id}/assign/{personnelId}")
    public MissionResponse unassign(@PathVariable Long id, @PathVariable Long personnelId) {
        return service.unassign(id, personnelId);
    }

    @PostMapping("/{id}/start")
    public MissionResponse start(@PathVariable Long id) {
        return service.start(id);
    }

    @PostMapping("/{id}/complete")
    public MissionResponse complete(@PathVariable Long id) {
        return service.complete(id);
    }

    @PostMapping("/{id}/cancel")
    public MissionResponse cancel(@PathVariable Long id,
                                  @Valid @RequestBody CancelMissionRequest request) {
        return service.cancel(id, request.reason());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
