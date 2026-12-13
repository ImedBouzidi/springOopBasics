package com.military.management.dto.personnel;

import com.military.management.domain.Rank;

import java.math.BigDecimal;
import java.util.Set;

/**
 * Fiche détaillée. Les champs spécifiques (specialty, commandLevel,
 * equipmentSerial) sont null quand ils ne s'appliquent pas au sous-type.
 */
public record PersonnelResponse(
        Long id,
        String matricule,
        String firstName,
        String lastName,
        String fullName,
        Rank rank,
        String rankLabel,
        String category,
        BigDecimal baseSalary,
        BigDecimal monthlyAllowance,
        boolean active,
        Long unitId,
        String unitCode,
        String unitName,
        String baseName,
        Set<String> skills,
        String specialty,
        String specialtyLabel,
        Integer commandLevel,
        Boolean staffOfficer,
        String equipmentSerial,
        String equipmentType,
        String equipmentCondition,
        long version
) {
}
