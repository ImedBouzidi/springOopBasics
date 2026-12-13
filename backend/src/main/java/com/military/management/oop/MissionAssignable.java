package com.military.management.oop;

/**
 * <b>Abstraction</b> : un contrat commun pour tout ce qui peut être déployé en mission.
 *
 * <p>Le service de mission ne dépend pas de {@code Soldier} ou {@code Officer}
 * (les classes concrètes), mais uniquement de cette interface. On peut donc
 * ajouter un futur {@code Drone} ou {@code Reservist} sans modifier le service.</p>
 */
public interface MissionAssignable {

    /** Identifiant métier stable (immuable). */
    String getMatricule();

    /** Décide si la personne peut partir en mission aujourd'hui. */
    boolean canBeDeployed();

    /** Libellé lisible utilisé dans les rapports (polymorphisme). */
    String assignmentLabel();
}
