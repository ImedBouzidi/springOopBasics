package com.military.management.dto.demo;

import java.util.List;
import java.util.Map;

/**
 * Réponse pédagogique : chaque structure de données est expliquée en français
 * simple, avec un exemple concret produit par le service.
 */
public record StructureDemoResponse(
        String title,
        String introduction,
        List<StructureCard> structures,
        List<String> patrolOrder,
        List<String> priorityOrder,
        Map<String, Long> personnelByRank,
        List<String> uniqueSkills,
        List<String> orderedSkills,
        Map<String, String> personnelByMatricule,
        String conclusion
) {

    public record StructureCard(
            String name,
            String family,
            String usage,
            String complexity,
            String explanation,
            int demoSize
    ) {
    }
}
