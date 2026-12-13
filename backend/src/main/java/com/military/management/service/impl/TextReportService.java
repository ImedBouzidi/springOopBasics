package com.military.management.service.impl;

import com.military.management.domain.Personnel;
import com.military.management.domain.Unit;
import com.military.management.exception.ReportGenerationException;
import com.military.management.exception.ResourceNotFoundException;
import com.military.management.repository.PersonnelRepository;
import com.military.management.repository.UnitRepository;
import com.military.management.service.ReportService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Génère un rapport texte. Aucune dépendance à un moteur PDF : l'important
 * est de montrer le flux d'une exception <b>vérifiée</b>.
 */
@Service
@Transactional(readOnly = true)
public class TextReportService implements ReportService {

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final UnitRepository units;
    private final PersonnelRepository personnel;

    public TextReportService(UnitRepository units, PersonnelRepository personnel) {
        this.units = units;
        this.personnel = personnel;
    }

    @Override
    public String generateUnitReport(Long unitId) throws ReportGenerationException {
        Unit unit = units.findDetailedById(unitId)
                .orElseThrow(() -> new ResourceNotFoundException("Unité", unitId));

        List<Personnel> members = personnel.findAllByUnitId(unitId);
        if (members.isEmpty()) {
            // Exception vérifiée : l'appelant DOIT la gérer ou la déclarer.
            throw new ReportGenerationException(
                    "Impossible de générer le rapport : l'unité " + unit.getCode()
                            + " ne contient aucun personnel");
        }

        BigDecimal totalPayroll = members.stream()
                .map(Personnel::monthlyAllowance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        StringBuilder report = new StringBuilder();
        report.append("============================================================\n")
                .append("RAPPORT MENSUEL — ").append(unit.getCode()).append(" ").append(unit.getName()).append('\n')
                .append("Base : ").append(unit.getBase().getName())
                .append(" (").append(unit.getBase().getLocation()).append(")\n")
                .append("Généré le : ").append(LocalDateTime.now().format(DATE_FORMAT)).append('\n')
                .append("Effectif : ").append(members.size()).append(" militaires\n")
                .append("Masse salariale : ").append(totalPayroll).append(" €\n")
                .append("============================================================\n");

        for (Personnel person : members) {
            report.append(String.format(
                    "%-12s %-35s %-10s %10s €%n",
                    person.getMatricule(),
                    person.assignmentLabel(),
                    person.getRank().label(),
                    person.monthlyAllowance()
            ));
        }

        report.append("============================================================\n");
        return report.toString();
    }
}
