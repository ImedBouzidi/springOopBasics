package com.military.management.domain;

import com.military.management.exception.BusinessRuleException;
import jakarta.persistence.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.math.BigDecimal;
import java.util.Objects;

/**
 * Un officier : autre sous-classe de {@link Personnel}.
 *
 * <p>Même contrat parent, comportement différent de {@link Soldier} :
 * c'est exactement ce qu'on appelle le polymorphisme.</p>
 */
@Entity
@Table(name = "officers")
@DiscriminatorValue("OFFICIER")
public class Officer extends Personnel {

    /** Niveau de commandement de 1 (jeune officier) à 5 (état-major). */
    @Min(1)
    @Max(5)
    @Column(name = "command_level", nullable = false)
    private int commandLevel;

    @Column(name = "staff_officer", nullable = false)
    private boolean staffOfficer;

    protected Officer() {
    }

    public Officer(String matricule,
                   String firstName,
                   String lastName,
                   Rank rank,
                   BigDecimal baseSalary,
                   Unit unit,
                   int commandLevel) {
        super(matricule, firstName, lastName, rank, baseSalary, unit);
        this.commandLevel = requireCommandLevel(commandLevel);
    }

    private static int requireCommandLevel(int level) {
        if (level < 1 || level > 5) {
            throw new IllegalArgumentException("Le niveau de commandement doit être entre 1 et 5");
        }
        return level;
    }

    @Override
    public String category() {
        return "OFFICIER";
    }

    /**
     * Polymorphisme : prime proportionnelle au niveau de commandement.
     */
    @Override
    public BigDecimal monthlyAllowance() {
        return getBaseSalary().add(BigDecimal.valueOf(commandLevel * 250L));
    }

    public void changeCommandLevel(int newLevel) {
        this.commandLevel = requireCommandLevel(newLevel);
    }

    public void assignToStaff() {
        this.staffOfficer = true;
    }

    public void removeFromStaff() {
        this.staffOfficer = false;
    }

    public int getCommandLevel() {
        return commandLevel;
    }

    public boolean isStaffOfficer() {
        return staffOfficer;
    }
}
