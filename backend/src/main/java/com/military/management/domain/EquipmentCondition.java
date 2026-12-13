package com.military.management.domain;

/** État d'un équipement. */
public enum EquipmentCondition {

    NEUF("Neuf"),
    BON("Bon état"),
    USE("Usé"),
    A_REPARER("À réparer");

    private final String label;

    EquipmentCondition(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
