package com.military.management.domain;

import java.math.BigDecimal;

/**
 * Spécialité d'un soldat.
 *
 * <p>Chaque constante porte une prime mensuelle. Le calcul de solde est ainsi
 * centralisé dans le domaine au lieu d'être éparpillé dans les contrôleurs.</p>
 */
public enum Specialty {

    INFANTERIE("Infanterie", new BigDecimal("120")),
    BLINDES("Blindés", new BigDecimal("180")),
    ARTILLERIE("Artillerie", new BigDecimal("160")),
    TRANSMISSION("Transmission", new BigDecimal("100")),
    GENIE("Génie", new BigDecimal("140")),
    MEDICAL("Médical", new BigDecimal("200")),
    RENSEIGNEMENT("Renseignement", new BigDecimal("220")),
    LOGISTIQUE("Logistique", new BigDecimal("90")),
    PILOTAGE("Pilotage", new BigDecimal("300"));

    private final String label;
    private final BigDecimal monthlyBonus;

    Specialty(String label, BigDecimal monthlyBonus) {
        this.label = label;
        this.monthlyBonus = monthlyBonus;
    }

    public String label() {
        return label;
    }

    public BigDecimal monthlyBonus() {
        return monthlyBonus;
    }
}
