package com.military.management.exception;

/**
 * Cas particulier de doublon : le matricule militaire est l'identité unique
 * d'un personnel. Une sous-classe permet un traitement dédié si nécessaire.
 */
public class DuplicateMatriculeException extends DuplicateResourceException {

    public DuplicateMatriculeException(String matricule) {
        super("matricule", matricule);
    }
}
