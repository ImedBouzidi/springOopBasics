package com.military.management.exception;

/**
 * Exception <b>non vérifiée</b> pour une règle métier violée
 * (mission déjà terminée, personnel inactif, etc.).
 * Elle sera traduite en HTTP 409 ou 422 par le handler global.
 */
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}
