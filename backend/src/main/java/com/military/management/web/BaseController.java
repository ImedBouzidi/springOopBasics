package com.military.management.web;

import com.military.management.dto.base.BaseRequest;
import com.military.management.dto.base.BaseResponse;
import com.military.management.service.BaseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/bases")
public class BaseController {

    private final BaseService service;

    public BaseController(BaseService service) {
        this.service = service;
    }

    @GetMapping
    public List<BaseResponse> list() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public BaseResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<BaseResponse> create(@Valid @RequestBody BaseRequest request) {
        BaseResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/bases/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public BaseResponse update(@PathVariable Long id, @Valid @RequestBody BaseRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
