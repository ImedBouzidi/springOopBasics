package com.military.management.domain;

/** Type d'unité militaire. */
public enum UnitType {

    INFANTERIE("Infanterie"),
    BLINDEE("Blindée"),
    AERIENNE("Aérienne"),
    NAVALE("Navale"),
    MEDICALE("Médicale"),
    LOGISTIQUE("Logistique"),
    RENSEIGNEMENT("Renseignement");

    private final String label;

    UnitType(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
