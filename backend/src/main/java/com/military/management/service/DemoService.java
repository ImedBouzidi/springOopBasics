package com.military.management.service;

import com.military.management.dto.demo.OopDemoResponse;
import com.military.management.dto.demo.StructureDemoResponse;

/** Démonstrations pédagogiques (POO + structures de données). */
public interface DemoService {

    OopDemoResponse oopDemo();

    StructureDemoResponse structureDemo();
}
