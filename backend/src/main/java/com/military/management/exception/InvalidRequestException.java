package com.military.management.exception;

/** Requête invalide (tri non autorisé, filtre incohérent...). Traduite en HTTP 400. */
public class InvalidRequestException extends RuntimeException {

    public InvalidRequestException(String message) {
        super(message);
    }
}
