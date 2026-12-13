package com.military.management.exception;

/** Conflit métier : une valeur unique existe déjà (matricule, code...). */
public class DuplicateResourceException extends RuntimeException {

    private final String field;
    private final Object value;

    public DuplicateResourceException(String field, Object value) {
        super("La valeur '" + value + "' existe déjà pour le champ '" + field + "'");
        this.field = field;
        this.value = value;
    }

    public String getField() {
        return field;
    }

    public Object getValue() {
        return value;
    }
}
