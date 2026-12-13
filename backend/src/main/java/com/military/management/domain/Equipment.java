package com.military.management.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * Équipement affecté à un soldat.
 *
 * <p>Le côté « propriétaire » de la relation OneToOne est dans {@link Soldier}.
 * Ici on ne stocke pas de référence inverse : moins de couplage, plus simple.</p>
 */
@Entity
@Table(name = "equipment",
       uniqueConstraints = @UniqueConstraint(name = "uk_equipment_serial", columnNames = "serial_number"))
public class Equipment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(name = "serial_number", nullable = false, length = 50, unique = true)
    private String serialNumber;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EquipmentType type;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EquipmentCondition condition;

    protected Equipment() {
    }

    public Equipment(String serialNumber, EquipmentType type, EquipmentCondition condition) {
        if (serialNumber == null || serialNumber.isBlank()) {
            throw new IllegalArgumentException("Le numéro de série est obligatoire");
        }
        this.serialNumber = serialNumber.trim();
        this.type = type == null ? EquipmentType.FUSIL : type;
        this.condition = condition == null ? EquipmentCondition.BON : condition;
    }

    public void changeCondition(EquipmentCondition newCondition) {
        if (newCondition == null) {
            throw new IllegalArgumentException("L'état de l'équipement est obligatoire");
        }
        this.condition = newCondition;
    }

    public Long getId() {
        return id;
    }

    public String getSerialNumber() {
        return serialNumber;
    }

    public EquipmentType getType() {
        return type;
    }

    public EquipmentCondition getCondition() {
        return condition;
    }
}
