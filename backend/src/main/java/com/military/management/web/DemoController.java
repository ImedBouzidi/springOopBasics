package com.military.management.web;

import com.military.management.dto.demo.OopDemoResponse;
import com.military.management.dto.demo.StructureDemoResponse;
import com.military.management.service.DemoService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints pédagogiques consommés par l'onglet « Concepts » du front Angular.
 */
@RestController
@RequestMapping("/api/demo")
public class DemoController {

    private final DemoService service;

    public DemoController(DemoService service) {
        this.service = service;
    }

    @GetMapping("/oop")
    public OopDemoResponse oop() {
        return service.oopDemo();
    }

    @GetMapping("/structures")
    public StructureDemoResponse structures() {
        return service.structureDemo();
    }
}
