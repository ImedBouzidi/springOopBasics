package com.military.management.domain;

/** Type d'équipement affecté à un soldat. */
public enum EquipmentType {

    FUSIL("Fusil d'assaut"),
    PISTOLET("Pistolet"),
    GILET("Gilet pare-balles"),
    CASQUE("Casque tactique"),
    RADIO("Radio tactique"),
    DRONE("Drone de reconnaissance"),
    VEHICULE("Véhicule blindé");

    private final String label;

    EquipmentType(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
