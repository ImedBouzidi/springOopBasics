package com.military.management.dto.demo;

import java.util.List;

/** Démonstration vivante des 4 piliers de la POO. */
public record OopDemoResponse(
        String title,
        String introduction,
        List<Pillar> pillars,
        List<String> polymorphicRoster
) {

    public record Pillar(
            String name,
            String simpleExplanation,
            String codeExample,
            String liveExample
    ) {
    }
}
