package com.military.management.exception;

/**
 * Exception <b>non vérifiée</b> (unchecked) : elle étend RuntimeException.
 *
 * <p>On l'utilise pour une ressource absente. Le contrôleur n'est pas obligé de
 * la déclarer ; le {@code GlobalExceptionHandler} la traduit en HTTP 404.</p>
 */
public class ResourceNotFoundException extends RuntimeException {

    private final String resource;
    private final Object identifier;

    public ResourceNotFoundException(String resource, Object identifier) {
        super(resource + " introuvable avec l'identifiant " + identifier);
        this.resource = resource;
        this.identifier = identifier;
    }

    public String getResource() {
        return resource;
    }

    public Object getIdentifier() {
        return identifier;
    }
}
