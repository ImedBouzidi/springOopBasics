package com.military.management.domain;

import com.military.management.exception.BusinessRuleException;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.Objects;

/**
 * Un soldat : hérite de {@link Personnel}.
 *
 * <p><b>Héritage</b> : il réutilise matricule, nom, unité, compétences...
 * et ajoute ce qui lui est propre : spécialité et équipement.</p>
 */
@Entity
@Table(name = "soldiers")
@DiscriminatorValue("SOLDAT")
public class Soldier extends Personnel {

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Specialty specialty;

    /**
     * Relation OneToOne LAZY : l'équipement n'est chargé que si on l'affiche.
     * Cascade ALL : sauvegarder le soldat sauvegarde son équipement.
     * orphanRemoval : retirer l'équipement supprime la ligne orpheline.
     */
    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "equipment_id", unique = true,
                foreignKey = @ForeignKey(name = "fk_soldier_equipment"))
    private Equipment equipment;

    protected Soldier() {
    }

    public Soldier(String matricule,
                   String firstName,
                   String lastName,
                   Rank rank,
                   BigDecimal baseSalary,
                   Unit unit,
                   Specialty specialty) {
        super(matricule, firstName, lastName, rank, baseSalary, unit);
        this.specialty = Objects.requireNonNull(specialty, "La spécialité est obligatoire");
    }

    @Override
    public String category() {
        return "SOLDAT";
    }

    /**
     * Polymorphisme : solde de base + prime liée à la spécialité.
     */
    @Override
    public BigDecimal monthlyAllowance() {
        return getBaseSalary().add(specialty.monthlyBonus());
    }

    public void changeSpecialty(Specialty newSpecialty) {
        this.specialty = Objects.requireNonNull(newSpecialty, "La spécialité est obligatoire");
    }

    public void assignEquipment(Equipment newEquipment) {
        if (newEquipment == null) {
            throw new BusinessRuleException("L'équipement est obligatoire");
        }
        this.equipment = newEquipment;
    }

    public void removeEquipment() {
        this.equipment = null;
    }

    public Specialty getSpecialty() {
        return specialty;
    }

    public Equipment getEquipment() {
        return equipment;
    }
}
