package com.military.management.domain;

/**
 * Priorité d'une mission.
 *
 * <p>Le {@code weight} est utilisé par une PriorityQueue dans la démonstration
 * des structures de données : plus le poids est élevé, plus la mission passe
 * en premier dans la file de traitement.</p>
 */
public enum MissionPriority {

    BASSE("Basse", 1),
    NORMALE("Normale", 2),
    HAUTE("Haute", 3),
    CRITIQUE("Critique", 4);

    private final String label;
    private final int weight;

    MissionPriority(String label, int weight) {
        this.label = label;
        this.weight = weight;
    }

    public String label() {
        return label;
    }

    public int weight() {
        return weight;
    }
}
