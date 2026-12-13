package com.military.management.service;

import com.military.management.exception.ReportGenerationException;

/**
 * Génération de rapports.
 *
 * <p>{@code throws ReportGenerationException} est visible dans le contrat :
 * l'appelant sait qu'un échec attendu peut survenir. C'est une exception
 * <b>vérifiée</b> (checked).</p>
 */
public interface ReportService {

    String generateUnitReport(Long unitId) throws ReportGenerationException;
}
