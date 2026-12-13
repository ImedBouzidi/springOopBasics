package com.military.management.mapper;

import com.military.management.domain.Equipment;
import com.military.management.domain.Officer;
import com.military.management.domain.Personnel;
import com.military.management.domain.Soldier;
import com.military.management.domain.Unit;
import com.military.management.dto.personnel.PersonnelResponse;
import com.military.management.dto.personnel.PersonnelSummaryResponse;
import org.springframework.stereotype.Component;

/**
 * Mapping entité → DTO.
 *
 * <p>Le contrôleur ne renvoie jamais une entité JPA : cela évite d'exposer des
 * champs sensibles, de déclencher du lazy loading pendant la sérialisation et
 * de créer des boucles JSON infinies.</p>
 */
@Component
public class PersonnelMapper {

    public PersonnelSummaryResponse toSummary(Personnel person) {
        Unit unit = person.getUnit();
        return new PersonnelSummaryResponse(
                person.getId(),
                person.getMatricule(),
                person.fullName(),
                person.getRank(),
                person.getRank().label(),
                person.category(),
                unit.getCode(),
                unit.getName(),
                person.isActive(),
                person.monthlyAllowance()
        );
    }

    /**
     * Mapping détaillé. Le {@code instanceof} est volontaire : il illustre le
     * polymorphisme côté lecture, sans exposer les sous-classes JPA au front.
     */
    public PersonnelResponse toDetail(Personnel person) {
        Unit unit = person.getUnit();
        String specialty = null;
        String specialtyLabel = null;
        Integer commandLevel = null;
        Boolean staffOfficer = null;
        String equipmentSerial = null;
        String equipmentType = null;
        String equipmentCondition = null;

        if (person instanceof Soldier soldier) {
            specialty = soldier.getSpecialty().name();
            specialtyLabel = soldier.getSpecialty().label();
            Equipment equipment = soldier.getEquipment();
            if (equipment != null) {
                equipmentSerial = equipment.getSerialNumber();
                equipmentType = equipment.getType().label();
                equipmentCondition = equipment.getCondition().label();
            }
        } else if (person instanceof Officer officer) {
            commandLevel = officer.getCommandLevel();
            staffOfficer = officer.isStaffOfficer();
        }

        return new PersonnelResponse(
                person.getId(),
                person.getMatricule(),
                person.getFirstName(),
                person.getLastName(),
                person.fullName(),
                person.getRank(),
                person.getRank().label(),
                person.category(),
                person.getBaseSalary(),
                person.monthlyAllowance(),
                person.isActive(),
                unit.getId(),
                unit.getCode(),
                unit.getName(),
                unit.getBase().getName(),
                person.getSkills(),
                specialty,
                specialtyLabel,
                commandLevel,
                staffOfficer,
                equipmentSerial,
                equipmentType,
                equipmentCondition,
                person.getVersion()
        );
    }
}
