package com.military.management.domain;

/** Cycle de vie d'une mission. Les transitions sont contrôlées dans l'entité. */
public enum MissionStatus {

    PLANIFIEE("Planifiée"),
    EN_COURS("En cours"),
    TERMINEE("Terminée"),
    ANNULEE("Annulée");

    private final String label;

    MissionStatus(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
