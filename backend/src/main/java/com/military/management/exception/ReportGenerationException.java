package com.military.management.exception;

/**
 * Exception <b>vérifiée</b> (checked) : elle étend Exception.
 *
 * <p>Contrairement à RuntimeException, le compilateur oblige l'appelant à la
 * gérer ou à la déclarer avec {@code throws}. On l'utilise pour un échec
 * attendu de génération de rapport (unité vide, format impossible, etc.).</p>
 *
 * <p>Le contrôleur la déclare ; le handler global la transforme en réponse 500
 * lisible sans exposer la stack trace.</p>
 */
public class ReportGenerationException extends Exception {

    public ReportGenerationException(String message) {
        super(message);
    }

    public ReportGenerationException(String message, Throwable cause) {
        super(message, cause);
    }
}
