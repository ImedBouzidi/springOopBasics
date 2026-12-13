package com.military.management.web;

import com.military.management.exception.ReportGenerationException;
import com.military.management.service.ReportService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Démonstration d'une exception <b>vérifiée</b>.
 *
 * <p>La méthode déclare {@code throws ReportGenerationException}. Si elle est
 * levée, Spring passe la main au {@code GlobalExceptionHandler} qui renvoie une
 * réponse JSON propre (HTTP 422), sans stack trace.</p>
 */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService service;

    public ReportController(ReportService service) {
        this.service = service;
    }

    @GetMapping(value = "/units/{unitId}", produces = MediaType.TEXT_PLAIN_VALUE)
    public String unitReport(@PathVariable Long unitId) throws ReportGenerationException {
        return service.generateUnitReport(unitId);
    }
}
